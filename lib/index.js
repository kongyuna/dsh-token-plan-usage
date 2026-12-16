// @ts-check
/**
 * dsh-token-plan-usage — host half.
 *
 * This plugin only READS usage. It registers no LLM adapter, never touches
 * `llm-pi-ai`, and never sends a chat request. The browser asks one route for
 * every plan's snapshot; the route resolves credentials host-side, probes each
 * upstream with a bounded timeout, and returns percentages/amounts/reset
 * instants only.
 *
 * Routes:
 *   GET  /dsh-token-plan-usage/usage           every configured plan
 *   POST /dsh-token-plan-usage/xiaomi-cookie   store a validated MiMo cookie
 */

import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { Config, planDescriptors } from "./config.js";
import { UsageCache, readJsonBody, redactError } from "./usage.js";
import { XIAOMI_DEFAULT_BASE, normalizeXiaomiCookie, probePlan, probeXiaomi } from "./plans.js";

export const name = "dsh-token-plan-usage";

/** `webServer` is required; `credentials` is reached through ctx.get. */
export const inject = ["webServer"];

export { Config };

const ROUTE_USAGE = "/dsh-token-plan-usage/usage";
const ROUTE_CONFIG = "/dsh-token-plan-usage/config";
const ROUTE_XIAOMI_COOKIE = "/dsh-token-plan-usage/xiaomi-cookie";
const CACHE_TTL_MS = 30_000;
const COOKIE_LIMIT = 8 * 1024;
const XIAOMI_COOKIE_REF = "XIAOMI_TOKEN_PLAN_COOKIE";
const XIAOMI_API_KEY_REF = "XIAOMI_TOKEN_PLAN_CN_API_KEY";

/**
 * Normalize an Origin header value (Node may hand back a string or a list).
 *
 * @param {unknown} value
 * @returns {string}
 */
function normalizeOrigin(value) {
	if (typeof value === "string") return value.trim();
	if (Array.isArray(value)) {
		for (const item of value) {
			if (typeof item === "string" && item.trim().length > 0) return item.trim();
		}
	}
	return "";
}

/**
 * True when the request body really is JSON: the media type must be exactly
 * `application/json`, not merely contain it (`application/jsonp` must fail).
 *
 * @param {unknown} header
 * @returns {boolean}
 */
function hasJSONContentType(header) {
	const value = Array.isArray(header) ? header[0] : header;
	if (typeof value !== "string") return false;
	return (value.split(";")[0] ?? "").trim().toLowerCase() === "application/json";
}

/**
 * Same-origin check for the local routes.
 *
 * The DSH desktop shell runs on a custom scheme (`dsh-app://`), so its proxied
 * requests either carry a non-web Origin or none at all — both are the app
 * itself and must pass. A web Origin is allowed only when it is the server's
 * own (loopback spellings count as equal). Everything else, like a page at
 * `http://evil.example`, is refused.
 *
 * CSRF is additionally blocked by the `application/json` requirement: a
 * cross-origin JSON POST is preflighted, and these routes answer OPTIONS with
 * 405 and send no `Access-Control-Allow-*` headers.
 *
 * @param {unknown} requestOrigin - the incoming `Origin` header
 * @param {unknown} expected - `ctx.webServer.getOrigin()`
 * @returns {boolean}
 */
export function sameOriginAllowed(requestOrigin, expected) {
	const got = normalizeOrigin(requestOrigin);
	const own = normalizeOrigin(expected);
	if (got.length === 0) return true;
	if (own.length === 0) return true;
	if (got === own) return true;
	if (!/^https?:/i.test(got)) return true;
	try {
		const a = new URL(got);
		const b = new URL(own);
		const loopback = (host) => host === "127.0.0.1" || host === "localhost" || host === "[::1]" || host === "::1";
		if (a.port === b.port && (a.hostname === b.hostname || (loopback(a.hostname) && loopback(b.hostname)))) return true;
	} catch {
		return false;
	}
	return false;
}

/**
 * Restrict a WebServer route to the local owner Peer. DSH 0.3 admits other
 * authenticated principals when a route's policy is `required`, while the
 * usage, display-config and cookie endpoints belong to the local account only.
 * The WebServer admits no Peer without authentication; the explicit check here
 * also fails closed for a direct handler call with no Peer.
 *
 * @param {(req: any, res: any, peer?: any) => unknown} handler
 * @returns {(req: any, res: any, peer?: any) => unknown}
 */
export function ownerOnly(handler) {
	return function ownerRouteHandler(req, res, peer) {
		if (peer?.principal?.kind !== "owner") {
			sendJSON(res, 403, { ok: false, code: "forbidden" });
			return;
		}
		return handler(req, res, peer);
	};
}

/**
 * @param {import("node:http").ServerResponse} res
 * @param {number} status
 * @param {unknown} value
 */
function sendJSON(res, status, value) {
	res.statusCode = status;
	res.setHeader("content-type", "application/json; charset=utf-8");
	res.setHeader("cache-control", "no-store");
	res.end(JSON.stringify(value));
}

/**
 * Resolve a credential reference through the Harness credentials seam, with a
 * process-environment fallback for headless/simple profiles.
 *
 * @param {any} ctx
 * @param {string} ref
 * @returns {Promise<string|undefined>}
 */
export async function resolveCredential(ctx, ref) {
	const credentials = ctx?.get?.("credentials");
	if (credentials !== undefined && typeof credentials.resolve === "function") {
		try {
			const hit = await credentials.resolve(ref);
			const value = hit?.value;
			if (typeof value === "string" && value.length > 0) return value;
		} catch {
			// fall through to the environment
		}
	}
	const env = typeof process !== "undefined" ? process.env?.[ref] : undefined;
	return typeof env === "string" && env.length > 0 ? env : undefined;
}

/** Metrics each plan can expose; any of them can occupy a ring slot. */
const DISPLAY_METRICS = Object.freeze({
	"opencode-go": Object.freeze(["rolling", "weekly", "monthly"]),
	"xiaomi-console": Object.freeze(["monthly", "balance"]),
	"deepseek-balance": Object.freeze(["balance"])
});

/** Default metric order when the user has not saved a display preference. */
const DISPLAY_DEFAULTS = Object.freeze({
	"opencode-go": Object.freeze(["rolling", "weekly", "monthly"]),
	"xiaomi-console": Object.freeze(["monthly"]),
	"deepseek-balance": Object.freeze(["balance"])
});

/**
 * @param {string} kind
 * @returns {readonly string[]}
 */
export function metricKeysForKind(kind) {
	return DISPLAY_METRICS[kind] ?? [];
}

/**
 * @param {string} kind
 * @returns {string[]}
 */
function defaultWindowsForKind(kind) {
	const defaults = DISPLAY_DEFAULTS[kind] ?? [];
	const allowed = metricKeysForKind(kind);
	const picked = defaults.filter((key) => allowed.includes(key));
	return picked.length > 0 ? [...picked] : [...allowed];
}

/** Ring segments: one to four arcs, never more than the candidate pool. */
export const RING_MIN = 1;
export const RING_MAX = 4;
const RING_DEFAULT_COUNT = 2;
/** Saved display version: v3 adds the low-remaining alert preference. */
const DISPLAY_VERSION = 3;
/** Warn below this remaining percentage unless the user saved another value. */
export const ALERT_DEFAULT_BELOW = 10;
/** A custom alert colour is a hex literal; `""` follows the theme's error colour. */
const ALERT_COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * Read the alert preference out of a saved display state.
 *
 * `alertBelow` is a percentage: the UI warns when the REMAINING ratio is
 * strictly below it, so 0 disables the warning. `alertColor` is `""` by
 * default, meaning "use the theme's error colour".
 *
 * @param {Record<string, unknown>} requested
 * @returns {{ alertBelow: number, alertColor: string }}
 */
export function normalizeAlert(requested) {
	const source = requested !== null && typeof requested === "object" ? requested : {};
	const below = source.alertBelow;
	const alertBelow = typeof below === "number" && Number.isInteger(below) && below >= 0 && below <= 100
		? below
		: ALERT_DEFAULT_BELOW;
	const color = source.alertColor;
	const alertColor = typeof color === "string" && ALERT_COLOR_RE.test(color.trim()) ? color.trim().toLowerCase() : "";
	return { alertBelow, alertColor };
}

/**
 * Every (plan, metric) that a ring segment may show. Plans named in `preferred`
 * (the card's own selection) come first, so a default ring starts from what the
 * user is looking at; otherwise configuration order is kept.
 *
 * @param {import("./config.js").PlanDescriptor[]} inScope
 * @param {readonly string[]} [preferred]
 * @returns {Array<{ planId: string, metric: string }>}
 */
export function ringPool(inScope, preferred = []) {
	/** @type {Array<{ planId: string, metric: string }>} */
	const pool = [];
	for (const plan of Array.isArray(inScope) ? inScope : []) {
		for (const metric of metricKeysForKind(plan.kind)) pool.push({ planId: plan.id, metric });
	}
	const rank = (planId) => {
		const index = preferred.indexOf(planId);
		return index === -1 ? preferred.length : index;
	};
	return pool
		.map((option, position) => ({ option, position }))
		.sort((a, b) => rank(a.option.planId) - rank(b.option.planId) || a.position - b.position)
		.map((entry) => entry.option);
}

/**
 * The largest segment count the current scope can fill with distinct metrics.
 *
 * @param {import("./config.js").PlanDescriptor[]} inScope
 * @returns {number} 0 when nothing is in scope
 */
export function ringCountLimit(inScope) {
	return Math.min(RING_MAX, ringPool(inScope).length);
}

/**
 * @param {unknown} raw
 * @param {import("./config.js").PlanDescriptor[]} inScope
 * @returns {{ planId: string, metric: string, capacity?: number } | undefined}
 */
function sanitizeRingSlot(raw, inScope) {
	if (raw === null || typeof raw !== "object") return undefined;
	const source = /** @type {Record<string, unknown>} */ (raw);
	const planId = source.planId;
	const metric = typeof source.metric === "string" ? source.metric : source.key;
	if (typeof planId !== "string" || typeof metric !== "string") return undefined;
	const plan = inScope.find((candidate) => candidate.id === planId);
	if (plan === undefined || !metricKeysForKind(plan.kind).includes(metric)) return undefined;
	/** @type {{ planId: string, metric: string, capacity?: number }} */
	const slot = { planId, metric };
	const capacity = source.capacity ?? source.full;
	if (typeof capacity === "number" && Number.isFinite(capacity) && capacity > 0) slot.capacity = capacity;
	return slot;
}

/**
 * Turn a saved ring into exactly `count` distinct slots: drop invalid and
 * duplicate entries, then fill the gaps from the pool in configuration order.
 * The result is shorter only when the pool itself is smaller than `count`.
 *
 * @param {unknown} rawSlots
 * @param {number} count
 * @param {import("./config.js").PlanDescriptor[]} inScope
 * @param {readonly string[]} [preferred] plans to draw the default segments from first
 * @returns {Array<{ planId: string, metric: string, capacity?: number }>}
 */
export function fillRing(rawSlots, count, inScope, preferred = []) {
	/** @type {Array<{ planId: string, metric: string, capacity?: number }>} */
	const out = [];
	const push = (slot) => {
		if (out.length >= count) return;
		if (out.some((item) => item.planId === slot.planId && item.metric === slot.metric)) return;
		out.push(slot);
	};
	for (const raw of Array.isArray(rawSlots) ? rawSlots : []) {
		const slot = sanitizeRingSlot(raw, inScope);
		if (slot !== undefined) push(slot);
	}
	for (const candidate of ringPool(inScope, preferred)) push({ planId: candidate.planId, metric: candidate.metric });
	return out;
}

/**
 * Collect the saved per-count presets. Accepts the v2 `rings` map, the v1
 * `ring` array (one segment count), and the oldest `iconPlanId` form.
 *
 * @param {Record<string, unknown>} requested
 * @param {import("./config.js").PlanDescriptor[]} inScope
 * @returns {Map<number, unknown[]>}
 */
function savedRingsOf(requested, inScope) {
	/** @type {Map<number, unknown[]>} */
	const saved = new Map();
	const rings = requested.rings;
	if (rings !== null && typeof rings === "object" && !Array.isArray(rings)) {
		for (const [key, value] of Object.entries(/** @type {Record<string, unknown>} */ (rings))) {
			const count = Number(key);
			if (Number.isInteger(count) && count >= RING_MIN && count <= RING_MAX && Array.isArray(value)) saved.set(count, value);
		}
	}
	if (saved.size === 0 && Array.isArray(requested.ring)) {
		const count = Math.min(RING_MAX, Math.max(RING_MIN, requested.ring.length));
		saved.set(count, requested.ring);
	}
	if (saved.size === 0 && typeof requested.iconPlanId === "string") {
		const plan = inScope.find((candidate) => candidate.id === requested.iconPlanId);
		if (plan !== undefined) {
			saved.set(2, metricKeysForKind(plan.kind).slice(0, 2).map((metric) => ({ planId: plan.id, metric })));
		}
	}
	return saved;
}

/**
 * Normalize the saved display preference against the plans currently in scope.
 *
 * State shape (v2):
 *   `{ plans: string[], ringCount: 1..4, rings: { "1": slots, ..., "4": slots } }`
 * - `plans` is only the card visibility list; each selected plan shows its
 *   complete metric set.
 * - `rings[n]` is the independent preset for an n-segment ring. Each count keeps
 *   its own settings, so switching counts never overwrites another count.
 * - `ring` is `rings[ringCount]`: the segments the sidebar ring draws, in order.
 * - `alertBelow`/`alertColor` are the low-remaining warning preference (v3).
 * A balance slot may carry an optional `capacity` (full amount) for a ratio arc.
 * The v1 shapes (`{ ring }`, `{ planId }`, `{ plans:[{id,windows}] }`,
 * `{ iconPlanId }`) migrate on read; nothing is rewritten until the next save.
 *
 * @param {Record<string, unknown>|null|undefined} state
 * @param {import("./config.js").PlanDescriptor[]} inScope
 * @returns {{ plans: string[], ringCount: number, ring: Array<{ planId: string, metric: string, capacity?: number }>, rings: Record<string, Array<{ planId: string, metric: string, capacity?: number }>>, alertBelow: number, alertColor: string }}
 */
export function normalizeDisplayState(state, inScope) {
	if (!Array.isArray(inScope) || inScope.length === 0) {
		return { plans: [], ringCount: 0, ring: [], rings: {}, ...normalizeAlert({}) };
	}
	const requested = state !== null && typeof state === "object" ? state : {};
	/** @type {string[]} */
	const plans = [];
	const pushPlan = (id) => {
		if (typeof id !== "string" || plans.includes(id)) return;
		if (!inScope.some((plan) => plan.id === id)) return;
		plans.push(id);
	};
	if (Array.isArray(requested.plans)) {
		for (const entry of requested.plans) {
			if (typeof entry === "string") pushPlan(entry);
			else if (entry !== null && typeof entry === "object") pushPlan(/** @type {{ id?: unknown }} */ (entry).id);
		}
	} else if (typeof requested.planId === "string") {
		pushPlan(requested.planId);
	}
	if (plans.length === 0) {
		for (const plan of inScope) pushPlan(plan.id);
	}

	const limit = ringCountLimit(inScope);
	const saved = savedRingsOf(requested, inScope);
	const savedCounts = [...saved.keys()];
	const wanted = Number.isInteger(requested.ringCount)
		? /** @type {number} */ (requested.ringCount)
		: savedCounts.length === 1 ? savedCounts[0] : RING_DEFAULT_COUNT;
	const ringCount = Math.min(limit, Math.max(RING_MIN, wanted));
	/** @type {Record<string, Array<{ planId: string, metric: string, capacity?: number }>>} */
	const rings = {};
	for (let count = RING_MIN; count <= limit; count += 1) {
		rings[String(count)] = fillRing(saved.get(count), count, inScope, plans);
	}
	return { plans, ringCount, ring: rings[String(ringCount)] ?? [], rings, ...normalizeAlert(requested) };
}

/**
 * Reorder and filter probe windows to the saved display order. If none of the
 * saved keys exist in this probe, keep the probe's own order rather than
 * blanking the card.
 *
 * @param {import("./usage.js").WindowView[]} windows
 * @param {string[]} keys
 * @returns {import("./usage.js").WindowView[]}
 */
export function orderWindows(windows, keys) {
	if (!Array.isArray(keys) || keys.length === 0) return windows;
	const byKey = new Map(windows.map((window) => [window.key, window]));
	const ordered = keys.map((key) => byKey.get(key)).filter((window) => window !== undefined);
	return ordered.length > 0 ? ordered : windows;
}

/**
 * @returns {string}
 */
export function displayConfigPath() {
	const home = typeof process !== "undefined" && typeof process.env?.DSH_HOME === "string" && process.env.DSH_HOME.length > 0
		? process.env.DSH_HOME
		: join(homedir(), ".dsh");
	return join(home, "dsh-token-plan-usage.json");
}

/**
 * @param {string} [file]
 * @returns {{ planId?: string, windows?: string[] }}
 */
export function readDisplayState(file = displayConfigPath()) {
	try {
		const parsed = JSON.parse(readFileSync(file, "utf8"));
		return parsed !== null && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
	} catch {
		return {};
	}
}

/**
 * @param {{ planId?: string|null, windows?: string[] }} state
 * @param {string} [file]
 */
export function writeDisplayState(state, file = displayConfigPath()) {
	mkdirSync(dirname(file), { recursive: true });
	const temp = `${file}.${process.pid}.tmp`;
	writeFileSync(temp, `${JSON.stringify(state, null, 2)}\n`, { mode: 0o600 });
	renameSync(temp, file);
}

/**
 * @param {{ id: string, kind: string, label: string, consoleUrl?: string }} plan
 * @param {string} status
 * @param {"xiaomi-cookie"} [setup]
 * @returns {PlanView}
 */
function noCredentialView(plan, status, setup) {
	return {
		id: plan.id,
		kind: plan.kind,
		label: plan.label,
		source: plan.explicit === true ? "config" : "default",
		status,
		windows: [],
		...(plan.consoleUrl === undefined ? {} : { consoleUrl: plan.consoleUrl }),
		...(setup === undefined ? {} : { setup })
	};
}

/**
 * @param {object} plan
 * @param {import("./usage.js").ProbeResult} result
 * @returns {PlanView}
 */
export function buildPlanView(plan, result) {
	const base = {
		id: /** @type {string} */ (plan.id),
		kind: /** @type {string} */ (plan.kind),
		label: /** @type {string} */ (plan.label),
		source: plan.explicit === true ? "config" : "default",
		...(plan.consoleUrl === undefined ? {} : { consoleUrl: plan.consoleUrl })
	};
	if (result.ok === true) {
		return {
			...base,
			status: "ok",
			windows: result.windows,
			fetchedAt: result.fetchedAt,
			...(result.planName === undefined ? {} : { planName: result.planName }),
			...(result.partial === true ? { partial: true } : {})
		};
	}
	const setup = plan.kind === "xiaomi-console" && (result.code === "auth" || result.code === "cookie-shape")
		? "xiaomi-cookie"
		: undefined;
	return {
		...base,
		status: result.code,
		windows: [],
		error: result.error,
		...(setup === undefined ? {} : { setup }),
		...(result.last === undefined ? {} : { last: result.last })
	};
}

/** Provider routes that make each plan's usage meaningful. */
const PLAN_PROVIDER_PATTERNS = Object.freeze({
	"opencode-go": /opencode[-_]?go/i,
	"xiaomi-console": /xiaomi|mimo/i,
	"deepseek-balance": /deepseek/i
});

/**
 * Read the model-provider routes currently registered in DSH. This is the
 * generic `llm` service, not another plugin's settings: a plan is only shown
 * when its provider is actually available in the model selector.
 *
 * @param {any} ctx
 * @returns {string[]|undefined} registered route keys, or undefined when the
 *   llm service is unavailable (callers then keep the previous behavior).
 */
export function activeProviders(ctx) {
	const llm = ctx?.get?.("llm");
	if (llm === undefined || typeof llm.listProviders !== "function") return undefined;
	try {
		const routes = llm.listProviders();
		if (!Array.isArray(routes)) return undefined;
		// `listProviders()` returns LlmProviderInfo objects today, but accept a
		// plain route-key array too so the filter survives a shape change.
		return routes
			.map((route) => {
				if (typeof route === "string") return route;
				if (route === null || typeof route !== "object") return undefined;
				for (const key of ["id", "provider", "providerId", "route", "key", "name"]) {
					const value = /** @type {Record<string, unknown>} */ (route)[key];
					if (typeof value === "string" && value.length > 0) return value;
				}
				return undefined;
			})
			.filter((route) => route !== undefined);
	} catch {
		return undefined;
	}
}

/**
 * Build the browser-facing client identity the DeepSeek account service
 * expects: the calling build's version, active locale and whole seconds east
 * of UTC. Mirrors the account UI's `AccountClientMetadata`.
 *
 * @param {any} ctx
 * @returns {{ version: string, locale: string, timezoneOffsetSeconds: number }}
 */
export function resolveAccountClient(ctx) {
	return {
		version: readHostVersion(ctx),
		locale: readHostLocale(),
		timezoneOffsetSeconds: -new Date().getTimezoneOffset() * 60
	};
}

/**
 * Read the running build's version from the profile boot anchor. The anchor
 * points at the `@deepseek-ai/dsh` package.json, whose version is the same one
 * the account UI inlines; fall back to a neutral value on an unexpected host.
 *
 * @param {any} ctx
 * @returns {string}
 */
function readHostVersion(ctx) {
	try {
		const profile = ctx?.get?.("profileContext");
		const anchor = profile?.installAnchor;
		if (typeof anchor === "string" && anchor.length > 0) {
			const parsed = JSON.parse(readFileSync(anchor, "utf8"));
			if (typeof parsed?.version === "string" && parsed.version.length > 0) return parsed.version;
		}
	} catch {
		// fall through to the neutral version
	}
	return "0.0.0";
}

/**
 * @returns {string}
 */
function readHostLocale() {
	try {
		const locale = Intl.DateTimeFormat().resolvedOptions().locale;
		if (typeof locale === "string" && locale.length > 0) return locale;
	} catch {
		// fall through to the neutral locale
	}
	return "en-US";
}

/**
 * Sanitize an unsaved config-page selection into a display state used only for
 * one preview probe. Unlike {@link normalizeDisplayState} it never injects
 * defaults: the preview must match exactly what the user has checked. Its
 * segment count is simply the number of ring entries sent, up to RING_MAX.
 *
 * @param {import("./config.js").PlanDescriptor[]} inScope
 * @param {readonly string[]} rawPlans
 * @param {readonly string[]} rawRing - `planId::metric[::capacity]` entries.
 * @returns {{ plans: string[], ringCount: number, ring: Array<{ planId: string, metric: string, capacity?: number }>, rings: Record<string, Array<{ planId: string, metric: string, capacity?: number }>> }|undefined}
 */
export function previewDisplayState(inScope, rawPlans, rawRing) {
	if (!Array.isArray(inScope) || inScope.length === 0) return undefined;
	/** @type {string[]} */
	const plans = [];
	for (const id of Array.isArray(rawPlans) ? rawPlans : []) {
		if (typeof id !== "string" || plans.includes(id)) continue;
		if (!inScope.some((plan) => plan.id === id)) continue;
		plans.push(id);
	}
	/** @type {Array<{ planId: string, metric: string, capacity?: number }>} */
	const ring = [];
	for (const raw of Array.isArray(rawRing) ? rawRing : []) {
		if (typeof raw !== "string") continue;
		const [planId, metric, capacityText] = raw.split("::");
		if (typeof planId !== "string" || typeof metric !== "string") continue;
		const plan = inScope.find((candidate) => candidate.id === planId);
		if (plan === undefined || !metricKeysForKind(plan.kind).includes(metric)) continue;
		if (ring.length >= RING_MAX) break;
		if (ring.some((slot) => slot.planId === planId && slot.metric === metric)) continue;
		/** @type {{ planId: string, metric: string, capacity?: number }} */
		const slot = { planId, metric };
		const capacity = Number(capacityText);
		if (Number.isFinite(capacity) && capacity > 0) slot.capacity = capacity;
		ring.push(slot);
	}
	if (plans.length === 0 && ring.length === 0) return undefined;
	return { plans, ringCount: ring.length, ring, rings: { [String(ring.length)]: ring } };
}

/**
 * A plan is in scope only when its provider route is registered. If the route
 * list is unknown (no llm service), keep the plan rather than silently hiding a
 * profile that does not expose the service.
 *
 * @param {{ kind: string }} plan
 * @param {string[]|undefined} providers
 * @returns {boolean}
 */
export function planInScope(plan, providers) {
	if (providers === undefined) return true;
	const pattern = PLAN_PROVIDER_PATTERNS[plan.kind];
	if (pattern === undefined) return true;
	return providers.some((provider) => pattern.test(provider));
}

/**
 * Resolve one plan's credential, probe it (through the cache), and build the
 * browser-safe view.
 *
 * @param {object} input
 * @param {import("./config.js").PlanDescriptor} input.plan
 * @param {UsageCache} input.cache
 * @param {(ref: string) => Promise<string|undefined>} input.resolve
 * @param {() => any} [input.getAccount] - DeepSeek account service getter.
 * @param {{ version: string, locale: string, timezoneOffsetSeconds: number }} [input.accountClient]
 * @param {{ fetchImpl?: typeof globalThis.fetch, now?: () => number, timeoutMs?: number }} input.deps
 * @param {boolean} input.force
 * @returns {Promise<PlanView>}
 */
async function resolvePlanView({ plan, cache, resolve, getAccount, accountClient, deps, force }) {
	const baseURL = plan.baseURL;
	const credentialRef = plan.credentialRef;
	const credential = await resolve(credentialRef);
	if (plan.kind === "deepseek-balance") {
		// The DeepSeek card reads the signed-in account wallet first and falls
		// back to the API key, so a missing key must not short-circuit the card.
		const key = `${plan.id}|${baseURL}|${credentialRef}`;
		const result = await cache.read(
			key,
			() => {
				let account;
				try {
					account = typeof getAccount === "function" ? getAccount() : undefined;
				} catch {
					account = undefined;
				}
				return probePlan({ plan: { ...plan, baseURL }, credential, account, client: accountClient, deps });
			},
			{ force }
		);
		return buildPlanView(plan, result);
	}
	if (credential === undefined) {
		if (plan.kind === "xiaomi-console") {
			const apiKey = await resolve(XIAOMI_API_KEY_REF);
			if (apiKey !== undefined) return noCredentialView(plan, "no-cookie", "xiaomi-cookie");
		}
		return noCredentialView(plan, "no-key");
	}
	const key = `${plan.id}|${baseURL}|${credentialRef}`;
	const result = await cache.read(
		key,
		() => probePlan({ plan: { ...plan, baseURL }, credential, deps }),
		{ force }
	);
	return buildPlanView(plan, result);
}

/**
 * Build the GET handler. Exported so tests can drive it with fake services.
 *
 * @param {object} input
 * @param {import("./config.js").PlanDescriptor[]} input.plans
 * @param {UsageCache} input.cache
 * @param {(ref: string) => Promise<string|undefined>} input.resolveCredential
 * @param {() => string[]|undefined} [input.listProviders]
 * @param {() => any} [input.getAccount] - DeepSeek account service getter.
 * @param {{ version: string, locale: string, timezoneOffsetSeconds: number }} [input.accountClient]
 * @param {() => any} [input.readDisplay]
 * @param {{ fetchImpl?: typeof globalThis.fetch, now?: () => number, timeoutMs?: number }} [input.deps]
 * @param {number} [input.refreshSeconds]
 * @returns {(req: any, res: any) => Promise<void>}
 */
export function createUsageHandler({
	plans,
	cache,
	resolveCredential: resolve,
	listProviders = () => undefined,
	getAccount = () => undefined,
	accountClient = undefined,
	readDisplay = readDisplayState,
	deps = {},
	refreshSeconds = 180
}) {
	const now = deps.now ?? Date.now;
	return async function usageHandler(req, res) {
		try {
			const search = new URL(String(req?.url ?? "/"), "http://localhost");
			const force = search.searchParams.get("refresh") === "1";
			const providers = listProviders();
			const inScope = plans.filter((plan) => planInScope(plan, providers));
			const savedDisplay = normalizeDisplayState(readDisplay(), inScope);
			const preview = search.searchParams.get("preview") === "1";
			let display = savedDisplay;
			if (preview) {
				const plansParam = search.searchParams.get("plans");
				const ringParam = search.searchParams.get("ring");
				const previewState = previewDisplayState(
					inScope,
					plansParam === null || plansParam.length === 0 ? [] : plansParam.split(","),
					ringParam === null || ringParam.length === 0 ? [] : ringParam.split(",")
				);
				if (previewState !== undefined) display = previewState;
			}
			/** @type {import("./config.js").PlanDescriptor[]} */
			const needed = [];
			const addNeeded = (id) => {
				if (needed.some((plan) => plan.id === id)) return;
				const plan = inScope.find((candidate) => candidate.id === id);
				if (plan !== undefined) needed.push(plan);
			};
			for (const id of display.plans) addNeeded(id);
			for (const slot of display.ring) addNeeded(slot.planId);
			const views = (await Promise.all(needed.map(async (plan) => {
				try {
					return await resolvePlanView({ plan, cache, resolve, getAccount, accountClient, deps, force });
				} catch (error) {
					// One broken plan must not blank the whole card, and a per-plan
					// failure must stay visible instead of looking like no plans.
					return buildPlanView(plan, { ok: false, code: "internal", error: redactError(error) });
				}
			}))).filter((view) => view !== undefined);
			sendJSON(res, 200, {
				ok: views.some((view) => view.status === "ok"),
				fetchedAt: now(),
				refreshSeconds,
				...(providers === undefined ? {} : { providers }),
				...(views.length === 0 ? { reason: providers !== undefined && providers.length === 0 ? "no-active-plans" : "no-plans" } : {}),
				display,
				plans: views
			});
		} catch (error) {
			// A top-level host failure is an error, not an empty reading: the
			// client must keep its last good data instead of clearing the panel.
			sendJSON(res, 500, {
				ok: false,
				code: "internal",
				error: redactError(error),
				fetchedAt: now()
			});
		}
	};
}

/**
 * Build the GET/POST handler for the plugin detail page's display settings.
 * Options come from plans whose provider is registered in DSH models; the
 * persisted state is a small host-side JSON file (no restart, no secrets).
 *
 * POST accepts `{ plans, ringCount, rings }`. `ringCount` must be 1–4 and no
 * larger than the number of distinct ring metrics in scope (`ringLimit`);
 * otherwise the request is refused with `code: "ring-count"`. Presets for the
 * other counts are kept, so changing the count never discards them.
 *
 * @param {object} input
 * @param {import("./config.js").PlanDescriptor[]} input.plans
 * @param {() => string[]|undefined} input.listProviders
 * @param {() => any} [input.readDisplay]
 * @param {(state: { version: number, plans: string[], ringCount: number, rings: Record<string, Array<{planId:string,metric:string,capacity?:number}>> }) => void} [input.writeDisplay]
 * @param {() => number} [input.now]
 * @returns {(req: any, res: any) => Promise<void>}
 */
export function createConfigHandler({
	plans,
	listProviders,
	readDisplay = readDisplayState,
	writeDisplay = writeDisplayState,
	getOrigin = () => undefined,
	now = Date.now
}) {
	return async function configHandler(req, res) {
		try {
			const providers = listProviders();
			const inScope = plans.filter((plan) => planInScope(plan, providers));
			const limit = ringCountLimit(inScope);
			if (req?.method !== undefined && req.method !== "GET" && req.method !== "POST") {
				sendJSON(res, 405, { ok: false, code: "method", error: "GET or POST required" });
				return;
			}
			if (req?.method === "POST") {
				const origin = typeof getOrigin === "function" ? getOrigin() : undefined;
				const requestOrigin = req?.headers?.origin;
				if (!sameOriginAllowed(requestOrigin, origin)) {
					sendJSON(res, 403, { ok: false, code: "origin", error: "same-origin request required", got: normalizeOrigin(requestOrigin) });
					return;
				}
				if (!hasJSONContentType(req?.headers?.["content-type"])) {
					sendJSON(res, 415, { ok: false, code: "content-type", error: "application/json required" });
					return;
				}
				let body;
				try {
					body = await readJsonBody(req, 32 * 1024);
				} catch {
					sendJSON(res, 400, { ok: false, code: "body", error: "expected a small JSON body" });
					return;
				}
				const source = body !== null && typeof body === "object" && !Array.isArray(body) ? body : {};
				const current = normalizeDisplayState(readDisplay(), inScope);

				/** @type {string[]} */
				const picked = [];
				const pushPlan = (id) => {
					if (typeof id !== "string" || picked.includes(id)) return;
					if (!inScope.some((plan) => plan.id === id)) return;
					picked.push(id);
				};
				if (Array.isArray(source.plans)) {
					for (const entry of source.plans) {
						if (typeof entry === "string") pushPlan(entry);
						else if (entry !== null && typeof entry === "object") pushPlan(/** @type {{ id?: unknown }} */ (entry).id);
					}
				} else if (typeof source.planId === "string") {
					pushPlan(source.planId);
				}
				if (picked.length === 0) {
					sendJSON(res, 400, { ok: false, code: "plans", error: "choose at least one plan available in DSH models" });
					return;
				}

				let count;
				if (source.ringCount !== undefined) {
					if (!Number.isInteger(source.ringCount) || source.ringCount < RING_MIN || source.ringCount > limit) {
						sendJSON(res, 400, { ok: false, code: "ring-count", error: `choose 1–${limit} ring segments`, ringLimit: limit });
						return;
					}
					count = source.ringCount;
				} else if (Array.isArray(source.ring)) {
					count = Math.min(limit, Math.max(RING_MIN, source.ring.length));
				} else {
					count = Math.min(limit, RING_DEFAULT_COUNT);
				}

				// Merge: keep every stored preset, replace only what this request sends.
				/** @type {Record<string, Array<{ planId: string, metric: string, capacity?: number }>>} */
				const rings = { ...current.rings };
				const incoming = source.rings !== null && typeof source.rings === "object" && !Array.isArray(source.rings)
					? /** @type {Record<string, unknown>} */ (source.rings)
					: {};
				for (const [key, value] of Object.entries(incoming)) {
					const size = Number(key);
					if (!Number.isInteger(size) || size < RING_MIN || size > limit || !Array.isArray(value)) continue;
					rings[String(size)] = fillRing(value, size, inScope, picked);
				}
				if (Array.isArray(source.ring)) rings[String(count)] = fillRing(source.ring, count, inScope, picked);
				const ring = rings[String(count)] ?? [];
				if (ring.length !== count) {
					sendJSON(res, 400, { ok: false, code: "ring", error: "not enough distinct metrics for that many segments" });
					return;
				}
				// The alert preference is optional per request: a save that only
				// changes the ring keeps the stored threshold and colour.
				let alertBelow = current.alertBelow;
				if (source.alertBelow !== undefined) {
					const value = source.alertBelow;
					if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value > 100) {
						sendJSON(res, 400, { ok: false, code: "alert-below", error: "alertBelow must be an integer from 0 to 100" });
						return;
					}
					alertBelow = value;
				}
				let alertColor = current.alertColor;
				if (source.alertColor !== undefined) {
					const value = source.alertColor;
					const text = typeof value === "string" ? value.trim() : value;
					if (text !== "" && (typeof text !== "string" || !ALERT_COLOR_RE.test(text))) {
						sendJSON(res, 400, { ok: false, code: "alert-color", error: "alertColor must be a #rgb or #rrggbb hex colour, or an empty string for the theme colour" });
						return;
					}
					alertColor = text === "" ? "" : text.toLowerCase();
				}
				const state = { version: DISPLAY_VERSION, plans: picked, ringCount: count, rings, alertBelow, alertColor };
				writeDisplay(state);
				sendJSON(res, 200, { ok: true, selected: { plans: picked, ringCount: count, ring, rings, alertBelow, alertColor } });
				return;
			}
			const selected = normalizeDisplayState(readDisplay(), inScope);
			sendJSON(res, 200, {
				ok: true,
				fetchedAt: now(),
				...(providers === undefined ? {} : { providers }),
				...(inScope.length === 0 ? { reason: "no-active-plans" } : {}),
				ringLimit: limit,
				plans: inScope.map((plan) => ({
					id: plan.id,
					kind: plan.kind,
					label: plan.label,
					metrics: metricKeysForKind(plan.kind)
				})),
				selected
			});
		} catch (error) {
			sendJSON(res, 200, { ok: false, code: "internal", error: redactError(error) });
		}
	};
}

/**
 * Build the POST handler that stores a validated MiMo console cookie.
 *
 * A pasted cookie is only stored after a live probe accepts it, so a typo can
 * never turn into a stored broken credential. The route answers application
 * errors with HTTP 200 and `{ ok: false, code }`, matching the usage route.
 *
 * @param {object} input
 * @param {() => string|undefined} input.getOrigin
 * @param {(ref: string, value: string) => Promise<void>} input.storeCookie
 * @param {import("./config.js").PlanDescriptor[]} input.plans
 * @param {{ fetchImpl?: typeof globalThis.fetch, now?: () => number, timeoutMs?: number }} [input.deps]
 * @returns {(req: any, res: any) => Promise<void>}
 */
export function createCookieHandler({ getOrigin, storeCookie, plans, deps = {} }) {
	const xiaomi = plans.find((plan) => plan.kind === "xiaomi-console");
	const baseURL = xiaomi?.baseURL ?? XIAOMI_DEFAULT_BASE;
	return async function cookieHandler(req, res) {
		try {
			if (req?.method !== undefined && req.method !== "POST") {
				sendJSON(res, 405, { ok: false, code: "method", error: "POST required" });
				return;
			}
			const origin = typeof getOrigin === "function" ? getOrigin() : undefined;
			const requestOrigin = req?.headers?.origin;
			if (!sameOriginAllowed(requestOrigin, origin)) {
				sendJSON(res, 403, { ok: false, code: "origin", error: "same-origin request required", got: normalizeOrigin(requestOrigin) });
				return;
			}
			if (!hasJSONContentType(req?.headers?.["content-type"])) {
				sendJSON(res, 415, { ok: false, code: "content-type", error: "application/json required" });
				return;
			}
			let body;
			try {
				body = await readJsonBody(req, COOKIE_LIMIT);
			} catch {
				sendJSON(res, 400, { ok: false, code: "body", error: "expected a small JSON body" });
				return;
			}
			const raw = body !== null && typeof body === "object" && !Array.isArray(body)
				? /** @type {Record<string, unknown>} */ (body).cookie
				: undefined;
			const normalized = normalizeXiaomiCookie(raw);
			if (normalized.ok === false) {
				sendJSON(res, 400, normalized);
				return;
			}
			const probe = await probeXiaomi({ cookie: normalized.cookie, baseURL, deps });
			if (probe.ok === false) {
				sendJSON(res, 200, probe);
				return;
			}
			try {
				await storeCookie(XIAOMI_COOKIE_REF, normalized.cookie);
			} catch (error) {
				sendJSON(res, 200, {
					ok: false,
					code: "store-failed",
					error: redactError(error, normalized.cookie)
				});
				return;
			}
			sendJSON(res, 200, { ok: true });
		} catch (error) {
			sendJSON(res, 200, { ok: false, code: "internal", error: redactError(error) });
		}
	};
}

/**
 * @param {any} ctx
 * @param {unknown} config
 */
export function apply(ctx, config) {
	const resolved = Config(config ?? {});
	const plans = planDescriptors(resolved);
	const cache = new UsageCache({ ttlMs: CACHE_TTL_MS });
	const deps = {
		fetchImpl: globalThis.fetch,
		now: Date.now,
		timeoutMs: resolved.timeoutMs
	};
	const resolve = (ref) => resolveCredential(ctx, ref);
	// The account service is resolved per request: it may mount after this
	// plugin, and the DeepSeek card falls back to the API key when it is absent.
	const getAccount = () => {
		try {
			return ctx.get("deepseekAccount");
		} catch {
			return undefined;
		}
	};
	const accountClient = resolveAccountClient(ctx);

	const usageHandler = createUsageHandler({
		plans,
		cache,
		resolveCredential: resolve,
		listProviders: () => activeProviders(ctx),
		getAccount,
		accountClient,
		readDisplay: () => readDisplayState(),
		deps,
		refreshSeconds: resolved.refreshSeconds
	});
	ctx.effect(
		() => ctx.webServer.register({ kind: "exact", path: ROUTE_USAGE, auth: "required", handler: ownerOnly(usageHandler) }),
		"dsh-token-plan-usage: usage route"
	);

	const configHandler = createConfigHandler({
		plans,
		listProviders: () => activeProviders(ctx),
		readDisplay: () => readDisplayState(),
		writeDisplay: (state) => writeDisplayState(state),
		getOrigin: () => {
			try {
				return ctx.webServer.getOrigin();
			} catch {
				return undefined;
			}
		}
	});
	ctx.effect(
		() => ctx.webServer.register({ kind: "exact", path: ROUTE_CONFIG, auth: "required", handler: ownerOnly(configHandler) }),
		"dsh-token-plan-usage: display config route"
	);

	const cookieHandler = createCookieHandler({
		getOrigin: () => {
			try {
				return ctx.webServer.getOrigin();
			} catch {
				return undefined;
			}
		},
		storeCookie: async (ref, value) => {
			const credentials = ctx.get("credentials");
			if (credentials === undefined || typeof credentials.set !== "function") {
				throw new Error("credentials service unavailable");
			}
			await credentials.set(ref, value);
		},
		plans,
		deps
	});
	ctx.effect(
		() => ctx.webServer.register({ kind: "exact", path: ROUTE_XIAOMI_COOKIE, auth: "required", handler: ownerOnly(cookieHandler) }),
		"dsh-token-plan-usage: xiaomi cookie route"
	);
}

/**
 * @typedef {{
 *   id: string,
 *   kind: string,
 *   label: string,
 *   source: "config"|"default",
 *   status: string,
 *   windows: import("./usage.js").WindowView[],
 *   consoleUrl?: string,
 *   fetchedAt?: number,
 *   planName?: string,
 *   partial?: boolean,
 *   error?: string,
 *   setup?: "xiaomi-cookie",
 *   last?: { windows: import("./usage.js").WindowView[], planName?: string, fetchedAt: number }
 * }} PlanView
 */
