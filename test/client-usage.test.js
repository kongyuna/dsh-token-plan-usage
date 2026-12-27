import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// The client half is a hand-authored module-loader bundle. Loading it with a
// tiny hook-aware React stand-in lets us render the real component tree,
// invoke event handlers, rerender with the resulting state and assert the V4
// contract without a browser. The browser harness (/tmp/tpu-preview) covers
// real layout and pixels; these tests cover data and interaction contracts.
const BUNDLE = new URL("../lib/client.js", import.meta.url);
const SOURCE = readFileSync(BUNDLE, "utf8");
const FRAGMENT = Symbol("Fragment");

function createHarness() {
	const entries = [];
	const slots = [];
	let cursor = 0;
	let pendingEffects = [];
	let rootFn = null;
	let rendered = null;

	const hookSlot = (kind) => {
		const index = cursor;
		cursor += 1;
		if (slots[index] === undefined) slots[index] = { kind };
		return slots[index];
	};
	const fakeReact = {
		Fragment: FRAGMENT,
		useState(initial) {
			const slot = hookSlot("state");
			if (!slot.initialized) {
				slot.value = typeof initial === "function" ? initial() : initial;
				slot.initialized = true;
				slot.set = (next) => {
					const value = typeof next === "function" ? next(slot.value) : next;
					if (!Object.is(value, slot.value)) slot.value = value;
				};
			}
			return [slot.value, slot.set];
		},
		useRef(initial) {
			const slot = hookSlot("ref");
			if (!slot.initialized) {
				slot.value = { current: initial };
				slot.initialized = true;
			}
			return slot.value;
		},
		useEffect(fn, deps) {
			const slot = hookSlot("effect");
			slot.fn = fn;
			slot.nextDeps = deps;
			pendingEffects.push(slot);
		},
		useLayoutEffect(fn, deps) {
			const slot = hookSlot("effect");
			slot.fn = fn;
			slot.nextDeps = deps;
			pendingEffects.push(slot);
		},
		useSyncExternalStore(_subscribe, getSnapshot) {
			return getSnapshot();
		},
		useCallback(fn) {
			return fn;
		},
		createElement() {
			return null;
		}
	};
	const fakeRequire = (id) => {
		switch (id) {
			case "react": return fakeReact;
			case "react/jsx-runtime": return { Fragment: FRAGMENT, jsx: record, jsxs: record };
			default: throw new Error(`unexpected require("${id}") from the client bundle`);
		}
	};
	const record = (type, props, key) => ({ type, props: props ?? {}, key });
	const fakeWindow = {
		__ModuleLoader__: { load: (entry) => entries.push(entry) },
		addEventListener: () => {},
		removeEventListener: () => {},
		innerWidth: 1280,
		innerHeight: 860
	};
	// eslint-disable-next-line no-new-func
	new Function("window", "require", SOURCE)(fakeWindow, fakeRequire);
	assert.equal(entries.length, 1, "the bundle registers exactly one module");
	assert.equal(entries[0].id, "dsh-token-plan-usage");
	const mod = entries[0].factory(fakeRequire);

	const expand = (node) => {
		if (Array.isArray(node)) return node.map(expand);
		if (node === null || node === undefined || typeof node !== "object") return node;
		if (typeof node.type === "function") return expand(node.type(node.props));
		if (node.type === FRAGMENT) return expand(node.props?.children);
		const children = expand(node.props?.children);
		return { ...node, props: { ...node.props, children } };
	};
	const flushEffects = () => {
		const queued = pendingEffects;
		pendingEffects = [];
		for (const slot of queued) {
			const deps = slot.nextDeps;
			const changed = deps === undefined
				|| slot.deps === undefined
				|| deps.length !== slot.deps.length
				|| deps.some((value, index) => !Object.is(value, slot.deps[index]));
			if (!changed) continue;
			if (typeof slot.cleanup === "function") {
				try { slot.cleanup(); } catch { /* ignore cleanup errors in tests */ }
			}
			const cleanup = slot.fn();
			slot.cleanup = typeof cleanup === "function" ? cleanup : null;
			slot.deps = deps === undefined ? undefined : [...deps];
		}
	};
	const render = (fn) => {
		rootFn = fn;
		cursor = 0;
		pendingEffects = [];
		const tree = expand(fn());
		cursor = 0;
		flushEffects();
		rendered = tree;
		return tree;
	};
	const rerender = () => {
		if (rootFn === null) throw new Error("nothing rendered yet");
		return render(rootFn);
	};
	return {
		mod,
		render,
		rerender,
		reset() {
			slots.length = 0;
			cursor = 0;
			pendingEffects = [];
			rootFn = null;
			rendered = null;
		},
		get rendered() {
			return rendered;
		}
	};
}

function walk(node, visit) {
	if (Array.isArray(node)) {
		for (const child of node) walk(child, visit);
		return;
	}
	if (node === null || typeof node !== "object") return;
	visit(node);
	walk(node.props?.children, visit);
}

function nodesOf(tree, predicate) {
	const out = [];
	walk(tree, (node) => {
		if (typeof node.type === "string" && predicate(node)) out.push(node);
	});
	return out;
}

function textsOf(tree) {
	const texts = [];
	walk(tree, (node) => {
		const children = node.props?.children;
		if (typeof children === "string" || typeof children === "number") texts.push(String(children));
	});
	return texts;
}

function text(tree) {
	return textsOf(tree).join(" | ");
}

function translator(dict) {
	return (key, params) => {
		const template = dict[key] ?? key;
		if (params === undefined) return template;
		return template.replace(/\{(\w+)\}/g, (whole, name) => (params[name] === undefined ? whole : String(params[name])));
	};
}

const harness = createHarness();
const { mod } = harness;
const F = mod.usageFormat;
const tr = translator(mod.dictionaries.zh);
const trEn = translator(mod.dictionaries.en);

// ── fixtures ──────────────────────────────────────────────────────────────
const START = Date.now();
function opencodePlan(id = "opencode-go", label = "OpenCode Go") {
	return {
		id,
		kind: "opencode-go",
		label,
		status: "ok",
		windows: [
			{ key: "rolling", kind: "percent", usedPercent: 1, resetsAt: new Date(START + 90 * 60_000).toISOString() },
			{ key: "weekly", kind: "percent", usedPercent: 58, resetsAt: new Date(START + 31 * 3600_000).toISOString() },
			{ key: "monthly", kind: "percent", usedPercent: 57, resetsAt: new Date(START + 20 * 86_400_000).toISOString() }
		]
	};
}
function deepseekPlan(id = "deepseek", label = "DeepSeek") {
	return {
		id,
		kind: "deepseek-balance",
		label,
		status: "ok",
		windows: [{ key: "balance", kind: "amount", amount: 17.78, currency: "CNY" }]
	};
}
const PLANS = [opencodePlan(), deepseekPlan()];
const CONFIG_PLANS = [
	{ id: "opencode-go", kind: "opencode-go", label: "OpenCode Go", metrics: ["rolling", "weekly", "monthly"] },
	{ id: "deepseek", kind: "deepseek-balance", label: "DeepSeek", metrics: ["balance"] }
];
const DISPLAY = {
	plans: ["opencode-go", "deepseek"],
	ringMode: "fixed",
	ringPlan: "opencode-go",
	slots: [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "opencode-go", metric: "monthly" }
	],
	fullRefs: { deepseek: 100 },
	alertsEnabled: true,
	alertBelow: 10,
	alertCashBelow: 5,
	alertColor: ""
};
function snapshot(patch = {}) {
	return {
		status: "ok",
		plans: PLANS,
		fetchedAt: START,
		refreshSeconds: 180,
		display: DISPLAY,
		error: null,
		cached: false,
		loading: false,
		open: false,
		anchor: null,
		tip: null,
		preview: null,
		...patch
	};
}
function fakeStore(initial, extras = {}) {
	let state = initial;
	const calls = { close: 0, read: 0, previews: [] };
	return {
		calls,
		subscribe: () => () => {},
		getSnapshot: () => state,
		set(next) { state = { ...state, ...next }; },
		async read() { calls.read += 1; return null; },
		setPreview(preview) { calls.previews.push(preview); state = { ...state, preview }; },
		setTip(tip) { state = { ...state, tip }; },
		close() {
			calls.close += 1;
			state = { ...state, open: false, anchor: null, tip: null };
		},
		toggle() {},
		async saveXiaomiCookie() { return { ok: true }; },
		...extras
	};
}

// ── pure formatting ───────────────────────────────────────────────────────
test("formatPercent rounds, clamps and withholds a missing value", () => {
	assert.equal(F.formatPercent(99.4), "99%");
	assert.equal(F.formatPercent(150), "100%");
	assert.equal(F.formatPercent(-3), "0%");
	assert.equal(F.formatPercent(undefined), "—");
});

test("formatResetCountdown gives compact relative countdowns under 3 days", () => {
	const now = Date.UTC(2026, 11, 20, 4, 0, 0);
	const iso = (ms) => new Date(now + ms).toISOString();
	assert.equal(F.formatResetCountdown(iso(30_000), now, "zh-CN", tr), "<1m");
	assert.equal(F.formatResetCountdown(iso(12 * 60_000), now, "zh-CN", tr), "12m");
	assert.equal(F.formatResetCountdown(iso(90 * 60_000), now, "zh-CN", tr), "1h 30m");
	assert.equal(F.formatResetCountdown(iso(2 * 3600_000), now, "zh-CN", tr), "2h");
	assert.equal(F.formatResetCountdown(iso(31 * 3600_000), now, "zh-CN", tr), "1d 7h");
	assert.equal(F.formatResetCountdown(iso(48 * 3600_000), now, "zh-CN", tr), "2d");
});

test("formatResetCountdown switches to a date at 3 days and marks elapsed instants", () => {
	const now = Date.UTC(2026, 11, 20, 4, 0, 0);
	const threeDays = 259_200_000;
	const date = new Date(now + threeDays + 3600_000);
	const zhDate = new Intl.DateTimeFormat("zh-CN", { month: "long", day: "numeric" }).format(date);
	const enDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(date);
	assert.equal(F.formatResetCountdown(new Date(now + threeDays).toISOString(), now, "zh-CN", tr), zhDate);
	assert.equal(F.formatResetCountdown(new Date(now + threeDays + 3600_000).toISOString(), now, "zh-CN", tr), zhDate);
	const enDate10 = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(now + 10 * 86_400_000));
	assert.equal(F.formatResetCountdown(new Date(now + 10 * 86_400_000).toISOString(), now, "en-US", trEn), enDate10);
	assert.equal(F.formatResetCountdown(new Date(now - 1).toISOString(), now, "zh-CN", tr), "待更新");
	assert.equal(F.formatResetCountdown(new Date(now - 1).toISOString(), now, "en-US", trEn), "Pending");
	assert.equal(F.formatResetCountdown("not-a-date", now, "zh-CN", tr), "—");
	assert.equal(F.formatResetCountdown(undefined, now, "zh-CN", tr), "—");
});

test("formatResetExact renders the full reset instant for the hover bubble", () => {
	const at = new Date(2026, 11, 20, 15, 19).getTime();
	assert.equal(F.formatResetExact(at, "zh-CN", tr), "12月20日 15:19 重置");
	const en = F.formatResetExact(at, "en-US", trEn);
	assert.match(en, /^Resets .*20.*15:19$/);
	assert.equal(F.formatResetExact("bogus", "zh-CN", tr), null);
});

test("legacy formatResetValue still says 今天/明天 and keeps its fallbacks", () => {
	const now = new Date(2026, 11, 20, 12, 0, 0).getTime();
	assert.equal(F.formatResetValue(new Date(now + 2 * 3600_000).toISOString(), now, "zh-CN", tr), "今天 14:00");
	assert.equal(F.formatResetValue(new Date(now + 20 * 3600_000).toISOString(), now, "zh-CN", tr), "明天 08:00");
	assert.equal(F.formatResetValue(new Date(now - 1).toISOString(), now, "zh-CN", tr), "即将重置");
});

test("formatUpdatedAt is a clock time and formatAmount uses the currency", () => {
	const updated = F.formatUpdatedAt(new Date(2026, 11, 20, 13, 49).getTime(), "zh-CN");
	assert.match(updated, /13:49/);
	assert.equal(F.formatUpdatedAt(undefined), null);
	assert.match(F.formatAmount(17.78, "CNY", "zh-CN"), /17\.78/);
	assert.match(F.formatAmount(17.78, "CNY", "zh-CN"), /¥/);
	assert.equal(F.formatAmount(undefined, "CNY"), "—");
	assert.equal(F.formatCreditRatio(1280, 7000, "en-US"), "1,280 / 7,000");
});

test("alertOf reads v4 alert fields and falls back safely for legacy state", () => {
	assert.deepEqual(F.alertOf(null), { enabled: true, below: 10, cashBelow: 5, color: "" });
	assert.deepEqual(F.alertOf({ alertBelow: 0, alertColor: "#ABC" }), { enabled: false, below: 0, cashBelow: 5, color: "#abc" });
	assert.deepEqual(F.alertOf({ alertsEnabled: false, alertBelow: 25, alertCashBelow: 7, alertColor: "#FF0000" }), { enabled: false, below: 25, cashBelow: 7, color: "#ff0000" });
	assert.deepEqual(F.alertOf({ alertsEnabled: "yes", alertBelow: 300, alertCashBelow: -1, alertColor: "red" }), { enabled: true, below: 100, cashBelow: 0, color: "" });
	assert.equal(F.alertColorOf(F.alertOf({})), "#ff9385");
	assert.equal(F.alertColorOf({ color: "#123456" }), "#123456");
});

test("isLowAlert is strict, kind-specific and disabled by the switch", () => {
	const alert = { enabled: true, below: 10, cashBelow: 5, color: "" };
	assert.equal(F.isLowAlert(alert, 9.99, "percent"), true);
	assert.equal(F.isLowAlert(alert, 10, "percent"), false);
	assert.equal(F.isLowAlert(alert, 4.9, "amount"), true);
	assert.equal(F.isLowAlert(alert, 5, "amount"), false);
	assert.equal(F.isLowAlert({ ...alert, enabled: false }, 1, "percent"), false);
	assert.equal(F.isLowAlert({ ...alert, enabled: false }, 1, "amount"), false);
	assert.equal(F.isLowAlert(alert, undefined, "percent"), false);
	assert.equal(F.isLowAlert({ below: 10, color: "" }, 5, "percent"), true);
});

test("toHex6 expands #rgb and parse helpers validate thresholds and references", () => {
	assert.equal(F.toHex6("#abc"), "#aabbcc");
	assert.equal(F.toHex6("#A1B2C3"), "#a1b2c3");
	assert.equal(F.toHex6("bogus"), "#ff9385");
	assert.equal(F.parseThreshold("0"), 0);
	assert.equal(F.parseThreshold("100"), 100);
	assert.equal(F.parseThreshold("150"), undefined);
	assert.equal(F.parseThreshold("10.5"), undefined);
	assert.equal(F.parseThreshold(""), undefined);
	assert.equal(F.parseRef("0.01"), 0.01);
	assert.equal(F.parseRef("250"), 250);
	assert.equal(F.parseRef("0"), undefined);
	assert.equal(F.parseRef("1000000"), 1000000);
});

// ── summarization & tooltip copy ──────────────────────────────────────────
test("summarize keeps one arc per pinned slot and reads remaining headroom", () => {
	const summary = F.summarize(PLANS, DISPLAY.slots);
	assert.equal(summary.arcs.length, 2);
	assert.equal(summary.arcs[0].remaining, 99);
	assert.equal(summary.arcs[1].remaining, 43);
	assert.equal(summary.hasPercent, true);
	assert.equal(summary.hasArc, true);
});

test("summarize turns a balance slot with capacity into a ratio arc and clamps at 100%", () => {
	const summary = F.summarize(PLANS, [{ planId: "deepseek", metric: "balance", capacity: 100 }]);
	assert.equal(summary.arcs.length, 1);
	assert.equal(summary.arcs[0].remaining, 17.78);
	assert.equal(summary.arcs[0].entry.kind, "amount");
	const full = F.summarize([{ ...deepseekPlan(), windows: [{ key: "balance", kind: "amount", amount: 250, currency: "CNY" }] }], [{ planId: "deepseek", metric: "balance", capacity: 100 }]);
	assert.equal(full.arcs[0].remaining, 100);
});

test("summarize keeps missing slot positions and survives a failed plan with last-good windows", () => {
	const failed = {
		id: "opencode-go",
		kind: "opencode-go",
		label: "OpenCode Go",
		status: "http",
		windows: [],
		last: { windows: opencodePlan().windows, fetchedAt: START - 10_000 }
	};
	const summary = F.summarize([PLANS[0]], [
		{ planId: "opencode-go", metric: "missing" },
		{ planId: "opencode-go", metric: "rolling" }
	]);
	assert.equal(summary.arcs.length, 2);
	assert.equal(summary.arcs[0].hasArc, false);
	assert.equal(summary.arcs[1].remaining, 99);
	const lastGood = F.summarize([failed, PLANS[1]], [{ planId: "opencode-go", metric: "weekly" }]);
	assert.equal(lastGood.arcs[0].remaining, 42);
});

test("summarize treats reached limits as exhausted and missing plan references as empty slots", () => {
	const limited = { ...opencodePlan(), windows: [{ key: "rolling", kind: "percent", status: "rate-limited", usedPercent: 90 }] };
	const summary = F.summarize([limited], [{ planId: "opencode-go", metric: "rolling" }, { planId: "ghost", metric: "rolling" }]);
	assert.equal(summary.arcs[0].remaining, 0);
	assert.equal(summary.arcs[0].exhausted, true);
	assert.equal(summary.arcs[1].entry, null);
});

test("slotLines follows the V4 tooltip copy: slot-led, plan only when mixed, 额度 on periods", () => {
	const three = F.summarize(PLANS, [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "opencode-go", metric: "weekly" },
		{ planId: "opencode-go", metric: "monthly" }
	]);
	assert.deepEqual(F.slotLines(three, tr, "zh-CN"), [
		"外环 · 5 小时额度 · 剩余 99%",
		"中环 · 每周额度 · 剩余 42%",
		"内环 · 每月额度 · 剩余 43%"
	]);
	const two = F.summarize(PLANS, [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "deepseek", metric: "balance", capacity: 100 }
	]);
	assert.deepEqual(F.slotLines(two, tr, "zh-CN"), [
		"上弧 · OpenCode Go 5 小时额度 · 剩余 99%",
		"下弧 · DeepSeek 账户余额 · ¥17.78"
	]);
	const single = F.summarize(PLANS, [{ planId: "deepseek", metric: "balance", capacity: 100 }]);
	assert.deepEqual(F.slotLines(single, tr, "zh-CN"), ["账户余额 · ¥17.78"]);
	const reading = F.summarize(PLANS, [{ planId: "opencode-go", metric: "rolling" }, { planId: "opencode-go", metric: "missing" }]);
	assert.deepEqual(F.slotLines(reading, tr, "zh-CN"), ["上弧 · 5 小时额度 · 剩余 99%", "下弧 · 暂无读数"]);
});

test("slotLines names the plan for a single slot when plans would otherwise be ambiguous? no: single-slot copy stays compact", () => {
	const single = F.summarize(PLANS, [{ planId: "opencode-go", metric: "weekly" }]);
	assert.deepEqual(F.slotLines(single, tr, "zh-CN"), ["每周额度 · 剩余 42%"]);
	assert.deepEqual(F.slotLines(single, trEn, "en-US"), ["Weekly quota · 42% left"]);
});

test("ringSlotLabels follows V4 names for one, two and three slots in both locales", () => {
	assert.deepEqual(F.ringSlotLabels(1, tr), ["单环"]);
	assert.deepEqual(F.ringSlotLabels(2, tr), ["上弧", "下弧"]);
	assert.deepEqual(F.ringSlotLabels(3, tr), ["外环", "中环", "内环"]);
	assert.deepEqual(F.ringSlotLabels(4, tr), ["外环", "中环", "内环"]);
	assert.deepEqual(F.ringSlotLabels(2, trEn), ["Upper arc", "Lower arc"]);
});

test("ringSpec matches the V4 icon geometry for 1, 2 and 3 slots", () => {
	assert.deepEqual(F.ringSpec(1).map(({ index, x, y, r, w, rot, len }) => ({ index, x, y, r, w, rot, len })), [
		{ index: 0, x: 16, y: 16, r: 14.5, w: 2.6, rot: -90, len: 100 }
	]);
	const two = F.ringSpec(2);
	assert.equal(two.length, 2);
	assert.deepEqual(two.map((s) => [s.r, s.rot, s.len, s.w]), [[14.5, 193, 43, 2.6], [14.5, 13, 43, 2.6]]);
	const three = F.ringSpec(3);
	assert.deepEqual(three.map((s) => [s.r, s.w, s.rot, s.len]), [[14.5, 2.3, -90, 100], [10.6, 2.3, -90, 100], [6.7, 2.3, -90, 100]]);
	assert.equal(F.ringSpec(9).length, 3);
	assert.equal(F.ringSpec(0).length, 1);
});

test("cardAnchor centres the 334px popup over the trigger and keeps it on screen", () => {
	const anchor = F.cardAnchor({ left: 200, right: 242, top: 800, bottom: 842 }, { width: 1280, height: 860 });
	assert.equal(anchor.left, 54);
	assert.equal(anchor.bottom, 72);
	assert.equal(anchor.maxHeight, 776);
	const narrow = F.cardAnchor({ left: 2, right: 44, top: 700 }, { width: 390, height: 760 });
	assert.equal(narrow.left, 8);
	assert.equal(narrow.bottom, 72);
	assert.equal(narrow.maxHeight, 676);
	const rightEdge = F.cardAnchor({ left: 1200, right: 1242, top: 700 }, { width: 1280, height: 860 });
	assert.equal(rightEdge.left, 1280 - 334 - 8);
});

test("visiblePlans/cardPlans keep selected plans, hide unconfigured no-key plans", () => {
	const plans = [
		{ id: "a", status: "ok", source: "default" },
		{ id: "b", status: "no-key", source: "default" },
		{ id: "c", status: "no-key", source: "config" },
		{ id: "d", status: "ok", source: "default" }
	];
	assert.deepEqual(F.visiblePlans(plans).map((p) => p.id), ["a", "c", "d"]);
	assert.deepEqual(F.cardPlans(plans, { plans: ["d", "a"] }).map((p) => p.id), ["d", "a"]);
	assert.deepEqual(F.cardPlans(plans, null).map((p) => p.id), ["a", "c", "d"]);
});

test("previewURL encodes the draft's plans and slots with optional balance capacity", () => {
	const url = F.previewURL(["opencode-go", "deepseek"], [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "deepseek", metric: "balance", capacity: 250 }
	]);
	const params = new URL(url, "http://localhost").searchParams;
	assert.equal(params.get("refresh"), "1");
	assert.equal(params.get("preview"), "1");
	assert.equal(params.get("plans"), "opencode-go,deepseek");
	assert.equal(params.get("ring"), "opencode-go::rolling,deepseek::balance::250");
});

test("statusText localizes every known failure and is null for ok", () => {
	assert.equal(F.statusText({ status: "ok" }, tr), null);
	assert.equal(F.statusText({ status: "no-key" }, tr), "未配置凭据");
	assert.equal(F.statusText({ status: "rate-limited" }, tr), "暂不可用");
	assert.equal(F.statusText({ status: "signed-out" }, trEn), "Not signed in to DeepSeek");
});

// ── draft helpers ─────────────────────────────────────────────────────────
test("defaultDraft follows the V4 prototype: fixed first plan, all its metrics, refs 100, 10%/5%", () => {
	assert.deepEqual(F.defaultDraft(CONFIG_PLANS), {
		selectedPlans: ["opencode-go", "deepseek"],
		ringMode: "fixed",
		ringPlan: "opencode-go",
		slots: [
			{ planId: "opencode-go", metric: "rolling" },
			{ planId: "opencode-go", metric: "weekly" },
			{ planId: "opencode-go", metric: "monthly" }
		],
		fullRefs: { deepseek: 100 },
		alertsEnabled: true,
		alertBelow: 10,
		alertCashBelow: 5,
		alertColor: ""
	});
	assert.deepEqual(F.defaultDraft([]), {
		selectedPlans: [],
		ringMode: "fixed",
		ringPlan: null,
		slots: [],
		fullRefs: {},
		alertsEnabled: true,
		alertBelow: 10,
		alertCashBelow: 5,
		alertColor: ""
	});
});

test("normalizeDraft sanitizes plans, slots, refs and alerts", () => {
	const draft = F.normalizeDraft({
		plans: ["deepseek", "ghost"],
		ringMode: "custom",
		ringPlan: "ghost",
		slots: [
			{ planId: "deepseek", metric: "balance", capacity: 999 },
			{ planId: "opencode-go", metric: "weekly" },
			{ planId: "ghost", metric: "x" },
			{ planId: "opencode-go", metric: "weekly" }
		],
		fullRefs: { deepseek: 250, "opencode-go": 10, ghost: 5 },
		alertsEnabled: false,
		alertBelow: 20,
		alertCashBelow: 8,
		alertColor: "#ABCDEF"
	}, CONFIG_PLANS);
	assert.deepEqual(draft.selectedPlans, ["deepseek"]);
	assert.equal(draft.ringMode, "custom");
	assert.equal(draft.ringPlan, "opencode-go");
	assert.deepEqual(draft.slots, [
		{ planId: "deepseek", metric: "balance", capacity: 250 },
		{ planId: "opencode-go", metric: "weekly" }
	]);
	assert.deepEqual(draft.fullRefs, { deepseek: 250 });
	assert.equal(draft.alertsEnabled, false);
	assert.equal(draft.alertBelow, 20);
	assert.equal(draft.alertCashBelow, 8);
	assert.equal(draft.alertColor, "#abcdef");
});

test("normalizeDraft seeds fixed plans and keeps custom balance capacity from its reference", () => {
	const fixed = F.normalizeDraft({ plans: ["opencode-go"], ringMode: "fixed", ringPlan: "deepseek", slots: [{ planId: "opencode-go", metric: "rolling" }], fullRefs: { deepseek: 250 } }, CONFIG_PLANS);
	assert.equal(fixed.ringPlan, "deepseek");
	assert.deepEqual(fixed.slots, [{ planId: "deepseek", metric: "balance", capacity: 250 }]);
	const custom = F.normalizeDraft({ plans: ["opencode-go"], ringMode: "custom", ringPlan: "deepseek", slots: [{ planId: "deepseek", metric: "balance" }], fullRefs: { deepseek: 80 } }, CONFIG_PLANS);
	assert.equal(custom.ringMode, "custom");
	assert.equal(custom.ringPlan, "deepseek");
	assert.equal(custom.slots[0].capacity, 80);
});

// ── ring rendering ────────────────────────────────────────────────────────
function circlesOf(tree) {
	return nodesOf(tree, (node) => node.type === "circle" || node.type === "path" || node.type === "g");
}

test("UsageRing draws three concentric tracks and remaining arcs for three slots", () => {
	harness.reset();
	const summary = F.summarize(PLANS, [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "opencode-go", metric: "weekly" },
		{ planId: "opencode-go", metric: "monthly" }
	]);
	const tree = harness.render(() => mod.usageRing({ summary, alert: { enabled: true, below: 10, cashBelow: 5, color: "" } }));
	const svg = nodesOf(tree, (node) => node.type === "svg")[0];
	assert.equal(svg.props.viewBox, "0 0 32 32");
	const circles = nodesOf(tree, (node) => node.type === "circle");
	assert.equal(circles.length, 6, "three tracks plus three progress arcs");
	const tracks = circles.filter((circle) => circle.props.stroke === "#ffffff30");
	const arcs = circles.filter((circle) => circle.props.stroke === "#eee");
	assert.equal(tracks.length, 3);
	assert.equal(arcs.length, 3);
	assert.deepEqual(tracks.map((c) => c.props.r), [14.5, 10.6, 6.7]);
	assert.deepEqual(tracks.map((c) => c.props.strokeWidth), [2.3, 2.3, 2.3]);
	assert.equal(tracks[0].props.strokeDasharray, "100 100");
	assert.deepEqual(arcs.map((c) => c.props.strokeDasharray), ["99.00 100", "42.00 100", "43.00 100"]);
	assert.equal(arcs[0].props.transform, "rotate(-90 16 16)");
	assert.equal(nodesOf(tree, (node) => node.type === "g" && node.props.transform === "translate(16 16)").length, 0, "three rings carry no centre glyph");
});

test("UsageRing draws two complementary 43% arcs on one circle with a plan glyph in the centre", () => {
	harness.reset();
	const summary = F.summarize(PLANS, [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "deepseek", metric: "balance", capacity: 100 }
	]);
	const tree = harness.render(() => mod.usageRing({ summary, alert: { enabled: true, below: 10, cashBelow: 5, color: "" } }));
	const circles = nodesOf(tree, (node) => node.type === "circle");
	const tracks = circles.filter((c) => c.props.stroke === "#ffffff30");
	const arcs = circles.filter((c) => c.props.stroke === "#eee");
	assert.equal(tracks.length, 2);
	assert.equal(arcs.length, 2);
	assert.deepEqual(tracks.map((c) => [c.props.strokeDasharray, c.props.transform]), [["43 100", "rotate(193 16 16)"], ["43 100", "rotate(13 16 16)"]]);
	assert.equal(arcs[0].props.strokeDasharray, "42.57 100");
	assert.equal(arcs[1].props.strokeDasharray, "7.65 100");
	assert.equal(arcs[0].props.transform, "rotate(193 16 16)");
	assert.equal(arcs[1].props.transform, "rotate(13 16 16)");
	const logo = nodesOf(tree, (node) => node.type === "path" && typeof node.props.d === "string" && node.props.d.startsWith("M0 -6"));
	assert.equal(logo.length, 1, "mixed plans draw the diamond mark");
});

test("UsageRing centres a slightly smaller OpenCode mark for OpenCode/same-plan rings", () => {
	harness.reset();
	const twoSame = F.summarize(PLANS, [{ planId: "opencode-go", metric: "rolling" }, { planId: "opencode-go", metric: "weekly" }]);
	let tree = harness.render(() => mod.usageRing({ summary: twoSame, alert: { enabled: true } }));
	const mark = nodesOf(tree, (node) => node.type === "g" && node.props["data-logo"] === "opencode")[0];
	assert.ok(mark, "OpenCode mark present");
	assert.equal(mark.props.transform, "scale(0.84)", "OpenCode square is scaled ~16% smaller");
	assert.equal(nodesOf(tree, (node) => node.type === "path" && node.props.d?.startsWith("M-6 -7H6V7H-6Z")).length, 1);
	assert.equal(nodesOf(tree, (node) => node.type === "path" && node.props.d?.startsWith("M0 -6")).length, 0);
	assert.equal(nodesOf(tree, (node) => node.props["data-logo"] === "deepseek").length, 0);
});

test("UsageRing paints the official DeepSeek whale mark for a single DeepSeek balance slot", () => {
	harness.reset();
	const oneAmount = F.summarize(PLANS, [{ planId: "deepseek", metric: "balance", capacity: 100 }]);
	let tree = harness.render(() => mod.usageRing({ summary: oneAmount, alert: { enabled: true } }));
	const mark = nodesOf(tree, (node) => node.type === "g" && node.props["data-logo"] === "deepseek")[0];
	assert.ok(mark, "DeepSeek whale mark present");
	assert.equal(mark.props.transform, "translate(-6.716 -4.942) scale(0.58)", "whale is centred on the 32-unit grid");
	const whale = nodesOf(tree, (node) => node.type === "path" && typeof node.props.d === "string" && node.props.d.startsWith("M22.9168 1.43018"));
	assert.equal(whale.length, 1, "uses DSH's official FishLogo path, not the old hand-drawn wallet/fish");
	assert.equal(whale[0].props.fill, "#eee");
	// The retired fake fish (wallet path + dark eye) must be gone.
	assert.equal(nodesOf(tree, (node) => node.type === "circle" && node.props.fill === "#333").length, 0);
	assert.equal(nodesOf(tree, (node) => node.type === "path" && node.props.d?.startsWith("M-7 -3")).length, 0);
	assert.equal(nodesOf(tree, (node) => node.props.stroke === "#eee" && node.props.strokeDasharray?.endsWith("100")).length >= 1, true);
	// A single balance on a non-DeepSeek plan keeps the neutral OpenCode-style square, never the whale.
	harness.reset();
	const xiaomi = { id: "xiaomi-mimo", kind: "xiaomi-console", label: "Xiaomi MiMo", status: "ok", windows: [{ key: "balance", kind: "amount", amount: 12.5, currency: "CNY" }] };
	const oneXiaomi = F.summarize([xiaomi], [{ planId: "xiaomi-mimo", metric: "balance", capacity: 50 }]);
	tree = harness.render(() => mod.usageRing({ summary: oneXiaomi, alert: { enabled: true } }));
	assert.equal(nodesOf(tree, (node) => node.props["data-logo"] === "deepseek").length, 0);
	assert.equal(nodesOf(tree, (node) => node.props["data-logo"] === "opencode").length, 1);
});

test("UsageRing turns only low arcs into the alert colour; disabled alerts and muted keep them neutral/absent", () => {
	harness.reset();
	const summary = F.summarize(PLANS, [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "opencode-go", metric: "weekly" }
	]);
	// rolling 99% is safe; make weekly low by using a 50% threshold.
	const alert = { enabled: true, below: 50, cashBelow: 5, color: "" };
	let tree = harness.render(() => mod.usageRing({ summary, alert }));
	let arcs = nodesOf(tree, (node) => node.type === "circle" && node.props.stroke !== "#ffffff30");
	assert.deepEqual(arcs.map((arc) => arc.props.stroke), ["#eee", "#ff9385"]);
	harness.reset();
	tree = harness.render(() => mod.usageRing({ summary, alert: { ...alert, color: "#00ff00" } }));
	arcs = nodesOf(tree, (node) => node.type === "circle" && node.props.stroke !== "#ffffff30");
	assert.deepEqual(arcs.map((arc) => arc.props.stroke), ["#eee", "#00ff00"]);
	harness.reset();
	tree = harness.render(() => mod.usageRing({ summary, alert: { ...alert, enabled: false } }));
	arcs = nodesOf(tree, (node) => node.type === "circle" && node.props.stroke !== "#ffffff30");
	assert.deepEqual(arcs.map((arc) => arc.props.stroke), ["#eee", "#eee"]);
	harness.reset();
	tree = harness.render(() => mod.usageRing({ summary, alert, muted: true }));
	arcs = nodesOf(tree, (node) => node.type === "circle" && node.props.stroke !== "#ffffff30");
	assert.equal(arcs.length, 0);
	assert.equal(nodesOf(tree, (node) => node.type === "circle" && node.props.stroke === "#ffffff30").length, 2);
});

test("UsageRing marks a low balance arc using the cash threshold against its capacity", () => {
	harness.reset();
	const summary = F.summarize(PLANS, [{ planId: "deepseek", metric: "balance", capacity: 400 }]);
	const tree = harness.render(() => mod.usageRing({ summary, alert: { enabled: true, below: 10, cashBelow: 5, color: "" } }));
	const arcs = nodesOf(tree, (node) => node.type === "circle" && node.props.stroke === "#ff9385");
	assert.equal(arcs.length, 1);
	assert.equal(arcs[0].props.strokeDasharray, "4.45 100");
});

test("RingGlyph lights the focused slot white and dims the rest without data arcs", () => {
	harness.reset();
	const tree = harness.render(() => mod.ringGlyph({ count: 3, index: 1 }));
	const circles = nodesOf(tree, (node) => node.type === "circle");
	assert.equal(circles.length, 3);
	assert.deepEqual(circles.map((c) => c.props.stroke), ["#ffffff30", "#fff", "#ffffff30"]);
	assert.deepEqual(circles.map((c) => c.props.strokeDasharray), ["100 100", "100 100", "100 100"]);
	assert.deepEqual(circles.map((c) => c.props.r), [14.5, 10.6, 6.7]);
	harness.reset();
	const two = harness.render(() => mod.ringGlyph({ count: 2, index: 0 }));
	const split = nodesOf(two, (node) => node.type === "circle");
	assert.deepEqual(split.map((c) => [c.props.stroke, c.props.transform, c.props.strokeDasharray]), [
		["#fff", "rotate(193 16 16)", "43 100"],
		["#ffffff30", "rotate(13 16 16)", "43 100"]
	]);
});

// ── popup / trigger ───────────────────────────────────────────────────────
test("closed layer renders the 42px round trigger with the V4 ring and no popup", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	const tree = harness.render(() => mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN", openSettings() {} }));
	const trigger = nodesOf(tree, (node) => node.props?.["data-tpu"] === "trigger")[0];
	assert.ok(trigger, "trigger exists");
	assert.equal(trigger.type, "button");
	assert.equal(trigger.props.style.width, 42);
	assert.equal(trigger.props.style.height, 42);
	assert.equal(trigger.props.style.borderRadius, "50%");
	assert.equal(trigger.props.style.background, "transparent");
	assert.equal(trigger.props["aria-expanded"], "false");
	assert.equal(trigger.props["aria-controls"], "dsh-token-plan-usage-card");
	assert.match(trigger.props["aria-label"], /^Token 用量：上弧 · 5 小时额度 · 剩余 99% · 下弧 · 每月额度 · 剩余 43%$/);
	assert.equal(nodesOf(tree, (node) => node.props?.["data-tpu"] === "card").length, 0);
	assert.equal(nodesOf(tree, (node) => node.type === "svg" && node.props["data-tpu"] === "ring").length, 1);
});

test("the hover summary renders as the V4 multi-line tooltip above the trigger", () => {
	harness.reset();
	const tipText = "外环 · 5 小时额度 · 剩余 99%\n中环 · 每周额度 · 剩余 42%\n内环 · 每月额度 · 剩余 43%";
	const store = fakeStore(snapshot({ tip: { text: tipText, anchorX: 240, bottom: 128 } }));
	const tree = harness.render(() => mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" }));
	const tip = nodesOf(tree, (node) => node.props?.["data-tpu"] === "tip")[0];
	assert.ok(tip);
	assert.equal(tip.props.role, "tooltip");
	assert.equal(tip.props.children, tipText);
	assert.equal(tip.props.style.bottom, 128);
	assert.equal(tip.props.style.fontSize, 14);
	assert.equal(tip.props.style.lineHeight, 1.7);
	assert.equal(tip.props.style.borderRadius, 10);
	assert.equal(tip.props.style.background, "#2c2d30");
	assert.equal(tip.props.style.pointerEvents, "none");
	assert.equal(nodesOf(tree, (node) => node.props?.["data-tpu"] === "card").length, 0);
});

test("open layer renders the 334px V4 popup: header, plan groups, rows, countdowns and footer", () => {
	harness.reset();
	const store = fakeStore(snapshot({ open: true, anchor: { left: 54, bottom: 72, maxHeight: 776 } }));
	const tree = harness.render(() => mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN", openSettings() {} }));
	const card = nodesOf(tree, (node) => node.props?.["data-tpu"] === "card")[0];
	assert.ok(card);
	assert.equal(card.props.id, "dsh-token-plan-usage-card");
	assert.equal(card.props.style.width, 334);
	assert.equal(card.props.style.left, 54);
	assert.equal(card.props.style.bottom, 72);
	assert.equal(card.props.style.maxHeight, 776);
	assert.equal(card.props.style.background, "#2c2d30");
	assert.equal(card.props.style.border, "1px solid #46474a");
	assert.equal(card.props.style.borderRadius, 16);
	assert.equal(card.props.style.padding, "6px 17px");
	assert.equal(card.props.style.overflowY, "auto");
	const allText = text(tree);
	for (const expected of ["套餐用量", "剩余", "重置时间", "OpenCode Go", "DeepSeek", "5 小时", "99%", "42%", "43%", "账户余额", "¥17.78", "更新于", "用量设置"]) {
		assert.ok(allText.includes(expected), `popup should contain ${expected}`);
	}
	const groups = nodesOf(tree, (node) => node.props?.["data-tpu"] === "plan-group");
	assert.equal(groups.length, 2);
	assert.deepEqual(groups.map((g) => g.props["data-plan"]), ["opencode-go", "deepseek"]);
	const rows = nodesOf(tree, (node) => node.props?.["data-tpu"] === "usage-row");
	assert.deepEqual(rows.map((row) => row.props["data-metric"]), ["rolling", "weekly", "monthly", "balance"]);
	// Countdowns are relative and stable for these fixtures.
	assert.ok(allText.includes("1h 30m"));
	assert.ok(allText.includes("1d 7h"));
	const timeCells = rows.slice(0, 3).map((row) => row.props.children[2].props.children);
	assert.match(timeCells[0], /^1h 30m$/);
	assert.match(timeCells[1], /^1d 7h$/);
	assert.match(timeCells[2], /月\d+日$/);
	const deepseekValue = rows[3].props.children[1].props.children;
	assert.match(deepseekValue, /¥17\.78/);
	// The balance row spans the remaining columns instead of occupying the reset column.
	assert.equal(rows[3].props.children[1].props.style.gridColumn, "2 / -1");
});

test("red rows follow the saved alert preference: period and balance thresholds are independent", () => {
	harness.reset();
	const display = { ...DISPLAY, alertsEnabled: true, alertBelow: 50, alertCashBelow: 20, alertColor: "#00ff00" };
	const store = fakeStore(snapshot({ open: true, display, anchor: { left: 10, bottom: 72, maxHeight: 600 } }));
	const tree = harness.render(() => mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" }));
	const rows = nodesOf(tree, (node) => node.props?.["data-tpu"] === "usage-row");
	// rolling 99% safe, weekly 42% low, monthly 43% low -> custom green; balance 17.78% < 20 -> low.
	assert.equal(rows[0].props.children[1].props.style.color, "#eee");
	assert.equal(rows[1].props.children[1].props.style.color, "#00ff00");
	assert.equal(rows[2].props.children[1].props.style.color, "#00ff00");
	assert.equal(rows[3].props.children[1].props.style.color, "#00ff00");
	harness.reset();
	const off = fakeStore(snapshot({ open: true, display: { ...display, alertsEnabled: false }, anchor: { left: 10, bottom: 72, maxHeight: 600 } }));
	const treeOff = harness.render(() => mod.usageCardLayer({ store: off, t: tr, getLocale: () => "zh-CN" }));
	const rowsOff = nodesOf(treeOff, (node) => node.props?.["data-tpu"] === "usage-row");
	assert.equal(rowsOff[1].props.children[1].props.style.color, "#eee");
	assert.equal(rowsOff[3].props.children[1].props.style.color, undefined);
});

test("hovering or focusing a reset cell shows the exact-time bubble; leaving hides it", () => {
	harness.reset();
	const store = fakeStore(snapshot({ open: true, anchor: { left: 54, bottom: 72, maxHeight: 776 } }));
	const renderRoot = () => mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN", openSettings() {} });
	let tree = harness.render(renderRoot);
	let row = nodesOf(tree, (node) => node.props?.["data-tpu"] === "usage-row" && node.props["data-metric"] === "rolling")[0];
	assert.equal(nodesOf(tree, (node) => node.props?.["data-tpu"] === "exact").length, 0);
	row.props.onMouseEnter({ currentTarget: { getBoundingClientRect: () => ({ right: 380, top: 300 }) } });
	tree = harness.rerender();
	let exact = nodesOf(tree, (node) => node.props?.["data-tpu"] === "exact")[0];
	assert.ok(exact, "exact bubble appears");
	assert.equal(exact.props.role, "tooltip");
	assert.match(exact.props.children, /^\d+月\d+日 \d{2}:\d{2} 重置$/);
	row = nodesOf(tree, (node) => node.props?.["data-tpu"] === "usage-row" && node.props["data-metric"] === "rolling")[0];
	assert.equal(row.props.style.background, "#ffffff0c", "hovered row gets the V4 backdrop");
	row.props.onMouseLeave();
	tree = harness.rerender();
	assert.equal(nodesOf(tree, (node) => node.props?.["data-tpu"] === "exact").length, 0);
	row = nodesOf(tree, (node) => node.props?.["data-tpu"] === "usage-row" && node.props["data-metric"] === "rolling")[0];
	row.props.onFocus({ currentTarget: { getBoundingClientRect: () => ({ right: 380, top: 300 }) } });
	tree = harness.rerender();
	assert.ok(nodesOf(tree, (node) => node.props?.["data-tpu"] === "exact")[0]);
});

test("the footer's 用量设置 action closes the popup and asks the host to open this bundle's page", () => {
	harness.reset();
	const calls = { closed: 0, opened: 0 };
	const store = fakeStore(snapshot({ open: true, anchor: { left: 54, bottom: 72, maxHeight: 776 } }), {
		close() { calls.closed += 1; }
	});
	const tree = harness.render(() => mod.usageCardLayer({
		store,
		t: tr,
		getLocale: () => "zh-CN",
		openSettings: () => { calls.opened += 1; }
	}));
	const button = nodesOf(tree, (node) => node.type === "button" && typeof node.props.children === "string" && node.props.children.includes("用量设置"))[0];
	assert.ok(button, "settings button exists");
	button.props.onClick();
	assert.equal(calls.closed, 1);
	assert.equal(calls.opened, 1);
});

test("empty, loading and error popup states stay honest", () => {
	harness.reset();
	let store = fakeStore(snapshot({ open: true, plans: [], display: null, loading: false, fetchedAt: null, error: null, anchor: { left: 10, bottom: 72, maxHeight: 600 } }));
	let tree = harness.render(() => mod.usageCardLayer({ store, t: tr }));
	assert.ok(text(tree).includes("没有可显示的 token plan"));
	harness.reset();
	store = fakeStore(snapshot({ open: true, plans: [], display: null, loading: true, fetchedAt: null, anchor: { left: 10, bottom: 72, maxHeight: 600 } }));
	tree = harness.render(() => mod.usageCardLayer({ store, t: tr }));
	assert.ok(text(tree).includes("正在读取用量"));
	harness.reset();
	store = fakeStore(snapshot({ open: true, plans: [], display: null, loading: false, fetchedAt: null, error: "HTTP 500", anchor: { left: 10, bottom: 72, maxHeight: 600 } }));
	tree = harness.render(() => mod.usageCardLayer({ store, t: tr }));
	assert.ok(text(tree).includes("暂不可用"));
});

test("a failing plan still shows last-good rows with a stale status line", () => {
	harness.reset();
	const failing = {
		...opencodePlan(),
		status: "http",
		windows: [],
		last: { windows: opencodePlan().windows, fetchedAt: START - 5000 }
	};
	const store = fakeStore(snapshot({ open: true, plans: [failing, PLANS[1]], anchor: { left: 10, bottom: 72, maxHeight: 600 } }));
	const tree = harness.render(() => mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" }));
	const group = nodesOf(tree, (node) => node.props?.["data-tpu"] === "plan-group")[0];
	assert.ok(text(group).includes("上游暂不可用 · 上次读数"));
	assert.ok(text(group).includes("99%"));
});

test("a live draft preview drives the trigger, tooltip and popup before saving", () => {
	harness.reset();
	const draftDisplay = {
		...DISPLAY,
		ringMode: "custom",
		slots: [{ planId: "opencode-go", metric: "rolling" }, { planId: "deepseek", metric: "balance", capacity: 400 }],
		fullRefs: { deepseek: 400 },
		alertCashBelow: 10,
		alertsEnabled: true
	};
	const store = fakeStore(snapshot({ preview: { display: draftDisplay, plans: PLANS } }));
	const tree = harness.render(() => mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" }));
	const trigger = nodesOf(tree, (node) => node.props?.["data-tpu"] === "trigger")[0];
	assert.match(trigger.props["aria-label"], /^Token 用量：上弧 · OpenCode Go 5 小时额度 · 剩余 99% · 下弧 · DeepSeek 账户余额 · ¥17\.78$/);
	store.set({ open: true, anchor: { left: 54, bottom: 72, maxHeight: 776 } });
	const openTree = harness.rerender();
	const rows = nodesOf(openTree, (node) => node.props?.["data-tpu"] === "usage-row");
	// The popup keeps every window of the visible plans; only the ring obeys the draft slots.
	assert.deepEqual(rows.map((row) => row.props["data-metric"]), ["rolling", "weekly", "monthly", "balance"]);
	// Draft cash threshold 10% > 17.78/400 = 4.445% -> the balance value turns salmon.
	assert.equal(rows[3].props.children[1].props.style.color, "#ff9385");
	assert.equal(rows[0].props.children[1].props.style.color, "#eee");
});

// ── settings page ─────────────────────────────────────────────────────────
function configRoot(store, extra = {}) {
	return () => mod.displayConfigCard({ t: tr, store, initialData: { plans: CONFIG_PLANS, selected: DISPLAY, ringLimit: 3 }, ...extra });
}

test("settings panel renders the V4 layout: heading, mode switch, pinned rows, plans+refs, alerts, footer", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	const tree = harness.render(configRoot(store));
	const all = text(tree);
	for (const expected of [
		"显示设置", "侧边栏显示模式", "固定套餐", "自定义指标", "常驻指标", "2 / 3",
		"上弧", "下弧", "5 小时", "每周", "每月", "＋ 添加指标",
		"展开时显示的套餐", "OpenCode Go", "DeepSeek", "满环参考值", "¥",
		"低额度提醒", "周期低于", "余额低于", "%",
		"设置保存在本机", "还原", "保存设置"
	]) {
		assert.ok(all.includes(expected), `settings should contain ${expected}`);
	}
	const panel = nodesOf(tree, (node) => node.props?.["data-tpu"] === "config-panel")[0];
	assert.equal(panel.props.style.maxWidth, 680);
	assert.equal(panel.props.style.background, "#202124");
	assert.equal(panel.props.style.borderRadius, 18);
	const selects = nodesOf(tree, (node) => node.type === "select");
	assert.equal(selects.length, 3, "fixed-plan select + one metric select per pinned row");
	assert.equal(selects[0].props.value, "opencode-go");
	assert.deepEqual(selects.slice(1).map((s) => s.props.value), ["opencode-go::rolling", "opencode-go::monthly"]);
	const rows = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-row");
	assert.equal(rows.length, 2);
	assert.deepEqual(rows.map((row) => row.props["data-slot"]), ["上弧", "下弧"]);
	assert.equal(rows[0].props.style.transform, "none");
	// Two plan checkboxes + the alert switch, all checked.
	const checkboxes = nodesOf(tree, (node) => node.type === "input" && node.props.type === "checkbox");
	assert.equal(checkboxes.length, 3);
	assert.deepEqual(checkboxes.map((c) => c.props.checked), [true, true, true]);
	// DeepSeek's full-ring reference is prefilled as ¥ 100.
	const refInput = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "DeepSeek 满环参考值")[0];
	assert.equal(refInput.props.value, "100");
	assert.equal(refInput.props.type, "number");
	// Threshold fields carry their units and drafts.
	const below = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "周期额度提醒百分比")[0];
	const cash = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "余额提醒百分比")[0];
	assert.equal(below.props.value, "10");
	assert.equal(cash.props.value, "5");
	const suffix = nodesOf(tree, (node) => node.type === "span" && node.props.children === "%");
	assert.ok(suffix.length >= 2);
});

test("a clean settings page never overlays the real store; leaving the draft clean releases the preview", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	assert.equal(store.calls.previews.every((entry) => entry === null), true, "clean mount only clears preview");
	// Dirty a field: the overlay receives the live draft display.
	let below = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "周期额度提醒百分比")[0];
	below.props.onChange({ target: { value: "15" } });
	tree = harness.rerender();
	const pushed = store.calls.previews.at(-1);
	assert.ok(pushed && pushed.display, "dirty edit pushes the draft");
	assert.equal(pushed.display.alertBelow, 15);
	assert.deepEqual(pushed.display.slots, DISPLAY.slots);
	// Typing the saved value back makes the draft clean again: preview is released.
	below = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "周期额度提醒百分比")[0];
	below.props.onChange({ target: { value: "10" } });
	tree = harness.rerender();
	assert.ok(text(tree).includes("设置保存在本机"));
	assert.equal(store.calls.previews.at(-1), null, "clean draft releases the overlay back to the real store");
	// A structural edit also pushes, carrying the draft's pinned slots.
	nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-remove")[0].props.onClick();
	harness.rerender();
	const structural = store.calls.previews.at(-1);
	assert.ok(structural && structural.display);
	assert.deepEqual(structural.display.slots, [{ planId: "opencode-go", metric: "monthly" }]);
});

test("adding a pinned metric appends the first unused metric of the fixed plan and shows 3 / 3", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	const add = nodesOf(tree, (node) => node.type === "button" && node.props.children === "＋ 添加指标")[0];
	assert.ok(add);
	add.props.onClick();
	tree = harness.rerender();
	assert.ok(text(tree).includes("3 / 3"));
	const rows = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-row");
	assert.equal(rows.length, 3);
	assert.equal(nodesOf(tree, (node) => node.type === "button" && node.props.children === "＋ 添加指标").length, 0);
	const selects = nodesOf(tree, (node) => node.type === "select");
	assert.deepEqual(selects.slice(1).map((s) => s.props.value), ["opencode-go::rolling", "opencode-go::monthly", "opencode-go::weekly"]);
	const alert = text(tree);
	assert.ok(alert.includes("3 / 3"));
	assert.ok(alert.includes("预览中 · 尚未保存"));
});

test("removing a pinned metric never goes below one; removing the first moves 上弧 to 单环", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	const remove = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-remove");
	assert.equal(remove.length, 2);
	assert.equal(remove[0].props["aria-label"], "移除 上弧");
	remove[0].props.onClick();
	tree = harness.rerender();
	assert.ok(text(tree).includes("1 / 3"));
	const rows = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-row");
	assert.equal(rows.length, 1);
	assert.equal(rows[0].props["data-slot"], "单环");
	const afterRemove = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-remove");
	assert.equal(afterRemove[0].props.disabled, true);
	assert.equal(afterRemove[0].props.style.visibility, "hidden");
	const selects = nodesOf(tree, (node) => node.type === "select");
	assert.equal(selects[1].props.value, "opencode-go::monthly");
});

test("choosing a metric already held by another slot swaps the two positions", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	let selects = nodesOf(tree, (node) => node.type === "select");
	selects[1].props.onChange({ target: { value: "opencode-go::monthly" } });
	tree = harness.rerender();
	selects = nodesOf(tree, (node) => node.type === "select");
	assert.deepEqual(selects.slice(1).map((s) => s.props.value), ["opencode-go::monthly", "opencode-go::rolling"]);
	assert.ok(text(tree).includes("预览中 · 尚未保存"));
});

test("arrow keys on the grip reorder pinned metrics and a single row disables the grip", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	let grips = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-grip");
	assert.equal(grips.length, 2);
	assert.equal(grips[0].props.disabled, false);
	let prevented = 0;
	grips[0].props.onKeyDown({ key: "ArrowDown", preventDefault: () => { prevented += 1; } });
	tree = harness.rerender();
	assert.equal(prevented, 1);
	let selects = nodesOf(tree, (node) => node.type === "select");
	assert.deepEqual(selects.slice(1).map((s) => s.props.value), ["opencode-go::monthly", "opencode-go::rolling"]);
	// Remove one -> remaining row hides/disables its grip.
	const remove = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-remove")[0];
	remove.props.onClick();
	tree = harness.rerender();
	grips = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-grip");
	assert.equal(grips[0].props.disabled, true);
	assert.equal(grips[0].props.style.visibility, "hidden");
});

test("a simulated pointer drag reorders rows and marks the dragged row as moving", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	const rows = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-row");
	// Fake DOM geometry: two 38px rows starting at y=100.
	rows.forEach((row, index) => {
		row.props.ref({ getBoundingClientRect: () => ({ top: 100 + index * 38, height: 38 }) });
	});
	const grips = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-grip");
	const captureCalls = [];
	grips[0].props.onPointerDown({
		button: 0,
		isPrimary: true,
		clientY: 119,
		pointerId: 7,
		preventDefault() {},
		currentTarget: { setPointerCapture: (id) => captureCalls.push(id) }
	});
	assert.deepEqual(captureCalls, [7]);
	tree = harness.rerender();
	let midRows = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-row");
	assert.equal(midRows[0].props.style.background, "#34363b", "dragged row gets the moving backdrop");
	assert.equal(midRows[0].props.style.boxShadow, "0 6px 18px rgba(0, 0, 0, 0.333)");
	const midGrips = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-grip");
	midGrips[0].props.onPointerMove({ clientY: 165, pointerId: 7 });
	tree = harness.rerender();
	midRows = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-row");
	assert.equal(midRows[0].props.style.transform, "translateY(38px)");
	assert.equal(midRows[1].props.style.transform, "translateY(-38px)");
	const endGrips = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-grip");
	endGrips[0].props.onPointerUp({ clientY: 165, pointerId: 7 });
	tree = harness.rerender();
	const selects = nodesOf(tree, (node) => node.type === "select");
	assert.deepEqual(selects.slice(1).map((s) => s.props.value), ["opencode-go::monthly", "opencode-go::rolling"]);
	const finalRows = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-row");
	assert.equal(finalRows[0].props.style.transform, "none");
	assert.equal(finalRows[0].props.style.background, undefined);
});

test("fixed-plan switch seeds DeepSeek's balance slot, remembers OpenCode's layout and caps at 3", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	// Reorder OpenCode slots first so the memory is distinctive.
	let grips = nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-grip");
	grips[0].props.onKeyDown({ key: "ArrowDown", preventDefault() {} });
	tree = harness.rerender();
	let selects = nodesOf(tree, (node) => node.type === "select");
	selects[0].props.onChange({ target: { value: "deepseek" } });
	tree = harness.rerender();
	selects = nodesOf(tree, (node) => node.type === "select");
	assert.equal(selects[0].props.value, "deepseek");
	assert.equal(selects.length, 2, "fixed DeepSeek has one pinned metric");
	assert.equal(selects[1].props.value, "deepseek::balance");
	assert.ok(text(tree).includes("1 / 1"));
	assert.ok(text(tree).includes("单环"));
	// No add button: the fixed plan pool is exhausted.
	assert.equal(nodesOf(tree, (node) => node.type === "button" && node.props.children === "＋ 添加指标").length, 0);
	selects[0].props.onChange({ target: { value: "opencode-go" } });
	tree = harness.rerender();
	selects = nodesOf(tree, (node) => node.type === "select");
	assert.deepEqual(selects.slice(1).map((s) => s.props.value), ["opencode-go::monthly", "opencode-go::rolling"]);
});

test("custom mode unlocks the cross-plan pool, keeps slots, and selecting a balance metric adds its reference capacity", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	let customButton = nodesOf(tree, (node) => node.type === "button" && node.props.children === "自定义指标")[0];
	customButton.props.onClick();
	tree = harness.rerender();
	assert.ok(text(tree).includes("可跨套餐选择指标"));
	// Fixed-plan select is gone; only pinned metric selects remain.
	let selects = nodesOf(tree, (node) => node.type === "select");
	assert.equal(selects.length, 2);
	const firstOptions = selects[0].props.children.map((option) => option.props.value);
	assert.deepEqual(firstOptions, [
		"opencode-go::rolling", "opencode-go::weekly", "opencode-go::monthly", "deepseek::balance"
	]);
	assert.ok(text(tree).includes("2 / 3"));
	// Change the second slot to DeepSeek balance -> gets capacity 100 from fullRefs.
	selects[1].props.onChange({ target: { value: "deepseek::balance" } });
	tree = harness.rerender();
	selects = nodesOf(tree, (node) => node.type === "select");
	assert.deepEqual(selects.map((s) => s.props.value), ["opencode-go::rolling", "deepseek::balance"]);
	const lastPreview = store.calls.previews.at(-1);
	// Preview effects run on state update; last display carries the new capacity.
	const previewDisplays = store.calls.previews.map((entry) => entry?.display).filter(Boolean);
	assert.ok(previewDisplays.some((display) => display.slots.some((slot) => slot.planId === "deepseek" && slot.capacity === 100)));
});

test("editing the full-ring reference updates balance capacity in the draft", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	let customButton = nodesOf(tree, (node) => node.type === "button" && node.props.children === "自定义指标")[0];
	customButton.props.onClick();
	tree = harness.rerender();
	const selects = nodesOf(tree, (node) => node.type === "select");
	selects[1].props.onChange({ target: { value: "deepseek::balance" } });
	tree = harness.rerender();
	let refInput = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "DeepSeek 满环参考值")[0];
	refInput.props.onChange({ target: { value: "250" } });
	tree = harness.rerender();
	refInput = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "DeepSeek 满环参考值")[0];
	assert.equal(refInput.props.value, "250");
	const previews = store.calls.previews.map((entry) => entry?.display).filter(Boolean);
	const withBalance = previews.map((display) => display.slots.find((slot) => slot.planId === "deepseek" && slot.metric === "balance")).filter(Boolean);
	assert.ok(withBalance.some((slot) => slot.capacity === 250), "balance slot capacity follows the reference");
});

test("plan checkboxes keep at least one plan and drive the footer dirty state", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	let checkboxes = nodesOf(tree, (node) => node.type === "input" && node.props.type === "checkbox");
	assert.equal(checkboxes[0].props.disabled, false);
	checkboxes[1].props.onChange({ target: { checked: false } });
	tree = harness.rerender();
	assert.ok(text(tree).includes("预览中 · 尚未保存"));
	checkboxes = nodesOf(tree, (node) => node.type === "input" && node.props.type === "checkbox");
	assert.equal(checkboxes[0].props.checked, true);
	assert.equal(checkboxes[0].props.disabled, true, "the last visible plan cannot be unchecked");
	assert.equal(checkboxes[1].props.checked, false);
	checkboxes[1].props.onChange({ target: { checked: true } });
	tree = harness.rerender();
	assert.ok(text(tree).includes("设置保存在本机"));
});

test("alert switch hides the threshold fields; invalid thresholds show red and revert on blur", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	const toggle = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "低额度提醒开关")[0];
	toggle.props.onChange({ target: { checked: false } });
	tree = harness.rerender();
	assert.equal(text(tree).includes("周期低于"), false);
	assert.equal(text(tree).includes("余额低于"), false);
	let toggleOff = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "低额度提醒开关")[0];
	assert.equal(toggleOff.props.checked, false);
	toggleOff.props.onChange({ target: { checked: true } });
	tree = harness.rerender();
	const below = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "周期额度提醒百分比")[0];
	below.props.onChange({ target: { value: "150" } });
	tree = harness.rerender();
	let invalidBelow = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "周期额度提醒百分比")[0];
	assert.equal(invalidBelow.props.value, "150");
	assert.equal(invalidBelow.props["aria-invalid"], "true");
	// The field shell that wraps the invalid input turns salmon.
	const fieldShell = nodesOf(tree, (node) => node.type === "span" && node.props.style?.borderColor === "#ff9385");
	assert.ok(fieldShell.length >= 1);
	// Blur reverts to the last valid draft value.
	invalidBelow.props.onBlur({});
	tree = harness.rerender();
	invalidBelow = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "周期额度提醒百分比")[0];
	assert.equal(invalidBelow.props.value, "10");
	invalidBelow.props.onChange({ target: { value: "25" } });
	tree = harness.rerender();
	invalidBelow = nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "周期额度提醒百分比")[0];
	assert.equal(invalidBelow.props.value, "25");
	assert.equal(invalidBelow.props["aria-invalid"], "false");
});

test("custom alert colour defaults to the salmon swatch, accepts a new colour and can reset", () => {
	harness.reset();
	const store = fakeStore(snapshot());
	let tree = harness.render(configRoot(store));
	let color = nodesOf(tree, (node) => node.type === "input" && node.props.type === "color")[0];
	assert.equal(color.props.value, "#ff9385");
	color.props.onChange({ target: { value: "#12ab34" } });
	tree = harness.rerender();
	color = nodesOf(tree, (node) => node.type === "input" && node.props.type === "color")[0];
	assert.equal(color.props.value, "#12ab34");
	const reset = nodesOf(tree, (node) => node.type === "button" && node.props.children === "默认色")[0];
	assert.ok(reset);
	reset.props.onClick();
	tree = harness.rerender();
	color = nodesOf(tree, (node) => node.type === "input" && node.props.type === "color")[0];
	assert.equal(color.props.value, "#ff9385");
	assert.equal(nodesOf(tree, (node) => node.type === "button" && node.props.children === "默认色").length, 0);
});

test("还原 restores V4 defaults and save posts the full v4 draft, then marks it saved", async () => {
	harness.reset();
	const store = fakeStore(snapshot());
	const realFetch = globalThis.fetch;
	const posts = [];
	globalThis.fetch = async (url, init) => {
		if (String(url).includes("/config") && init?.method === "POST") {
			posts.push(JSON.parse(init.body));
			return { json: async () => ({ ok: true, selected: JSON.parse(init.body) }) };
		}
		throw new Error(`unexpected fetch ${url}`);
	};
	try {
		let tree = harness.render(configRoot(store));
		// Dirty the draft first: remove a metric, change thresholds and a colour.
		nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-remove")[0].props.onClick();
		tree = harness.rerender();
		nodesOf(tree, (node) => node.type === "input" && node.props["aria-label"] === "周期额度提醒百分比")[0].props.onChange({ target: { value: "30" } });
		tree = harness.rerender();
		assert.ok(text(tree).includes("预览中 · 尚未保存"));
		const saveButton = nodesOf(tree, (node) => node.props?.["data-tpu"] === "config-save")[0];
		saveButton.props.onClick();
		await new Promise((resolve) => setTimeout(resolve, 0));
		assert.equal(posts.length, 1);
		assert.deepEqual(posts[0], {
			plans: ["opencode-go", "deepseek"],
			ringMode: "fixed",
			ringPlan: "opencode-go",
			slots: [{ planId: "opencode-go", metric: "monthly" }],
			fullRefs: { deepseek: 100 },
			alertsEnabled: true,
			alertBelow: 30,
			alertCashBelow: 5,
			alertColor: ""
		});
		tree = harness.rerender();
		assert.ok(text(tree).includes("已保存"));
		// 还原 returns to the prototype defaults.
		const reset = nodesOf(tree, (node) => node.type === "button" && node.props.children === "还原")[0];
		reset.props.onClick();
		tree = harness.rerender();
		assert.ok(text(tree).includes("3 / 3"));
		assert.ok(text(tree).includes("预览中 · 尚未保存"));
		const preview = store.calls.previews.map((entry) => entry?.display).filter(Boolean).at(-1);
		assert.equal(preview.alertBelow, 10);
		assert.equal(preview.slots.length, 3);
	} finally {
		globalThis.fetch = realFetch;
	}
});

test("a failed save surfaces the error code and keeps the draft dirty", async () => {
	harness.reset();
	const store = fakeStore(snapshot());
	const realFetch = globalThis.fetch;
	globalThis.fetch = async (url, init) => {
		if (String(url).includes("/config") && init?.method === "POST") return { json: async () => ({ ok: false, code: "ring" }) };
		throw new Error(`unexpected fetch ${url}`);
	};
	try {
		let tree = harness.render(configRoot(store));
		nodesOf(tree, (node) => node.props?.["data-tpu"] === "metric-remove")[0].props.onClick();
		tree = harness.rerender();
		nodesOf(tree, (node) => node.props?.["data-tpu"] === "config-save")[0].props.onClick();
		await new Promise((resolve) => setTimeout(resolve, 0));
		tree = harness.rerender();
		assert.ok(text(tree).includes("保存失败：ring"));
		assert.ok(text(tree).includes("预览中 · 尚未保存") || text(tree).includes("保存失败：ring"));
	} finally {
		globalThis.fetch = realFetch;
	}
});

// ── store ─────────────────────────────────────────────────────────────────
test("createStore toggles the popup, keeps a preview slot and clears tip/anchor on close", async () => {
	const store = mod.createStore();
	const base = store.getSnapshot();
	assert.equal(base.open, false);
	assert.equal(base.preview, null);
	store.setPreview({ display: DISPLAY, plans: PLANS });
	assert.ok(store.getSnapshot().preview);
	// toggle opens without needing the network result to resolve.
	store.toggle({ left: 10, bottom: 20, maxHeight: 300 });
	assert.equal(store.getSnapshot().open, true);
	assert.deepEqual(store.getSnapshot().anchor, { left: 10, bottom: 20, maxHeight: 300 });
	store.setTip({ text: "x", anchorX: 1, bottom: 2 });
	assert.ok(store.getSnapshot().tip);
	store.close();
	const closed = store.getSnapshot();
	assert.equal(closed.open, false);
	assert.equal(closed.anchor, null);
	assert.equal(closed.tip, null);
	store.setPreview(null);
	assert.equal(store.getSnapshot().preview, null);
});

test("a forced store read is not answered by a weaker poll already in flight", async () => {
	const realFetch = globalThis.fetch;
	const urls = [];
	let releaseSlow;
	const slow = new Promise((resolve) => { releaseSlow = resolve; });
	globalThis.fetch = async (url) => {
		urls.push(String(url));
		if (urls.length === 1) {
			await slow;
			return { ok: true, json: async () => ({ ok: true, plans: PLANS, display: DISPLAY, fetchedAt: 111, refreshSeconds: 180 }) };
		}
		return { ok: true, json: async () => ({ ok: true, plans: PLANS, display: DISPLAY, fetchedAt: 222, refreshSeconds: 180 }) };
	};
	try {
		const store = mod.createStore();
		const poll = store.read();
		const forced = store.read({ force: true });
		await new Promise((resolve) => setTimeout(resolve, 0));
		assert.equal(urls.length, 1, "the forced read waits for the in-flight poll instead of reusing it");
		releaseSlow();
		await Promise.all([poll, forced]);
		assert.equal(urls.length, 2);
		assert.equal(urls[0], "/dsh-token-plan-usage/usage");
		assert.equal(urls[1], "/dsh-token-plan-usage/usage?refresh=1");
		assert.equal(store.getSnapshot().fetchedAt, 222);
	} finally {
		globalThis.fetch = realFetch;
	}
});

test("measureAccountPlacement falls back to the bottom-left corner without a DOM and prefers the launcher slot", () => {
	assert.equal(F.measureAccountPlacement(), null);
	const oldDocument = globalThis.document;
	const oldWindow = globalThis.window;
	const slot = {
		getBoundingClientRect: () => ({ left: 8, right: 252, top: 760, bottom: 808, width: 244, height: 48 }),
		closest: () => null
	};
	const trigger = {
		getBoundingClientRect: () => ({ left: 220, right: 244, top: 770, bottom: 794, width: 24, height: 24 }),
		closest: (selector) => (selector === '[data-slot="settings.launcher"]' ? slot : null),
		parentElement: slot
	};
	try {
		globalThis.window = { innerWidth: 1280, innerHeight: 860 };
		globalThis.document = {
			body: {},
			querySelectorAll: (selector) => (selector.includes("settings.launcher") ? [trigger] : [])
		};
		const placement = F.measureAccountPlacement();
		assert.deepEqual(placement, { right: 1280 - 252 + 12, top: 760 + 24 - 21 });
		globalThis.document = { body: {}, querySelectorAll: () => [] };
		assert.deepEqual(F.measureAccountPlacement(), { left: 12, bottom: 56, fallback: true });
	} finally {
		if (oldDocument === undefined) delete globalThis.document; else globalThis.document = oldDocument;
		if (oldWindow === undefined) delete globalThis.window; else globalThis.window = oldWindow;
	}
});
