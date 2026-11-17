import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// The client half is a hand-authored module-loader bundle. Loading it with
// stub React modules is the only way to exercise its pure formatting and the
// rendered tree without a browser.
const BUNDLE = new URL("../lib/client.js", import.meta.url);

function loadBundle({ executeEffects = false, refNode = null } = {}) {
	const source = readFileSync(BUNDLE, "utf8");
	const entries = [];
	const FRAGMENT = Symbol("Fragment");
	const fakeWindow = {
		__ModuleLoader__: { load: (entry) => entries.push(entry) },
		addEventListener: () => {},
		removeEventListener: () => {},
		innerWidth: 1440,
		innerHeight: 900
	};
	const record = (type, props, key) => ({ type, props: props ?? {}, key });
	const fakeRequire = (id) => {
		switch (id) {
			case "react":
				return {
					Fragment: FRAGMENT,
					useState: (initial) => [typeof initial === "function" ? initial() : initial, () => {}],
					useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
					useEffect: executeEffects ? (fn) => { fn(); } : () => {},
					useRef: (initial) => ({ current: refNode ?? initial ?? null }),
					useCallback: (fn) => fn,
					createElement: () => null
				};
			case "react/jsx-runtime":
				return { Fragment: FRAGMENT, jsx: record, jsxs: record };
			default:
				throw new Error(`unexpected require("${id}") from the client bundle`);
		}
	};
	// eslint-disable-next-line no-new-func
	new Function("window", "require", source)(fakeWindow, fakeRequire);
	assert.equal(entries.length, 1, "the bundle registers exactly one module");
	assert.equal(entries[0].id, "dsh-token-plan-usage");
	return entities(entries[0].factory(fakeRequire), FRAGMENT);
}

function entities(mod, FRAGMENT) {
	return { mod, FRAGMENT };
}

const { mod, FRAGMENT } = loadBundle();

function translator(dict) {
	return (key, params) => {
		const template = dict[key] ?? key;
		if (params === undefined) return template;
		return template.replace(/\{(\w+)\}/g, (whole, name) => (params[name] === undefined ? whole : String(params[name])));
	};
}
const tr = translator(mod.dictionaries.zh);
const trEn = translator(mod.dictionaries.en);

function walk(node, visit) {
	if (Array.isArray(node)) {
		for (const child of node) walk(child, visit);
		return;
	}
	if (node === null || typeof node !== "object") return;
	if (typeof node.type === "function") {
		walk(node.type(node.props), visit);
		return;
	}
	if (node.type === FRAGMENT) {
		walk(node.props.children, visit);
		return;
	}
	visit(node);
	walk(node.props?.children, visit);
}

function textsOf(tree) {
	const texts = [];
	walk(tree, (node) => {
		const children = node.props?.children;
		if (typeof children === "string" || typeof children === "number") texts.push(String(children));
	});
	return texts;
}

function nodesWhere(tree, predicate) {
	const found = [];
	walk(tree, (node) => {
		if (predicate(node)) found.push(node);
	});
	return found;
}

function fakeStore(state) {
	const current = { open: false, tip: null, anchor: null, plans: [], status: "idle", fetchedAt: null, error: null, loading: false, ...state };
	return {
		subscribe: () => () => {},
		getSnapshot: () => current,
		read: async () => null,
		toggle: () => {},
		close: () => {},
		setTip: () => {},
		saveXiaomiCookie: async () => ({ ok: true })
	};
}

const OPENCODE = {
	id: "opencode-go",
	kind: "opencode-go",
	label: "OpenCode Go",
	source: "default",
	status: "ok",
	consoleUrl: "https://opencode.ai/console/",
	windows: [
		{ key: "rolling", kind: "percent", status: "ok", usedPercent: 20, resetsAt: "2026-11-07T21:00:00.000Z" },
		{ key: "weekly", kind: "percent", status: "ok", usedPercent: 88, resetsAt: "2026-11-09T00:00:00.000Z" },
		{ key: "monthly", kind: "percent", status: "ok", usedPercent: 46, resetsAt: "2026-12-03T13:15:46.000Z" }
	]
};
const XIAOMI = {
	id: "xiaomi-mimo",
	kind: "xiaomi-console",
	label: "Xiaomi MiMo",
	source: "default",
	status: "no-cookie",
	setup: "xiaomi-cookie",
	consoleUrl: "https://platform.xiaomimimo.com/#/console/plan-manage",
	windows: []
};
const DEEPSEEK = {
	id: "deepseek",
	kind: "deepseek-balance",
	label: "DeepSeek",
	source: "default",
	status: "ok",
	consoleUrl: "https://platform.deepseek.com/usage",
	windows: [{ key: "balance", kind: "amount", amount: 110, currency: "CNY", granted: 10, toppedUp: 100 }]
};

// ── dictionaries / exports ────────────────────────────────────────────────

test("client exports the slot and locale requirements plus both dictionaries", () => {
	assert.deepEqual(mod.inject, ["slots", "locale"]);
	assert.equal(typeof mod.apply, "function");
	for (const key of ["title", "noPlans", "noCookie", "setupCookie", "balance", "credits", "signedOut", "accountError", "apiKeyHint", "accountSignInHint"]) {
		assert.equal(typeof mod.dictionaries.zh[key], "string");
		assert.equal(typeof mod.dictionaries.en[key], "string");
	}
});

// ── formatting ────────────────────────────────────────────────────────────

test("formatPercent rounds, clamps and withholds a missing value", () => {
	const { formatPercent } = mod.usageFormat;
	assert.equal(formatPercent(38.4), "38%");
	assert.equal(formatPercent(0), "0%");
	assert.equal(formatPercent(100), "100%");
	assert.equal(formatPercent(140), "100%");
	assert.equal(formatPercent(undefined), "—");
});

test("formatResetValue gives a clock time inside a day and a date beyond it", () => {
	const { formatResetValue } = mod.usageFormat;
	const now = Date.parse("2026-11-07T06:00:00.000Z");
	const clock = formatResetValue("2026-11-07T21:00:00.000Z", now, "en-GB", trEn);
	assert.match(clock, /^\d{2}:\d{2}$/);
	const expectedDate = new Intl.DateTimeFormat("en-GB", { month: "short", day: "numeric" }).format(new Date("2026-11-09T00:00:00.000Z"));
	assert.equal(formatResetValue("2026-11-09T00:00:00.000Z", now, "en-GB", trEn), expectedDate);
	assert.equal(formatResetValue("2026-11-07T05:00:00.000Z", now, "en-GB", trEn), "Resetting");
	assert.equal(formatResetValue("not a date", now, "en-GB", trEn), "—");
});

test("formatUpdatedAt is a clock time", () => {
	const { formatUpdatedAt } = mod.usageFormat;
	const expected = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit" }).format(new Date("2026-11-07T13:30:00.000Z"));
	assert.equal(formatUpdatedAt(Date.parse("2026-11-07T13:30:00.000Z"), "en-GB"), expected);
	assert.equal(formatUpdatedAt(undefined, "en-GB"), null);
});

test("formatAmount uses the requested currency and falls back safely", () => {
	const { formatAmount } = mod.usageFormat;
	assert.match(formatAmount(110, "CNY", "zh-CN"), /110/);
	assert.match(formatAmount(110, "CNY", "en-US"), /110/);
	assert.equal(formatAmount(undefined, "CNY", "en-US"), "—");
});

test("formatCreditRatio compacts big counters and refuses partial input", () => {
	const { formatCreditRatio } = mod.usageFormat;
	assert.match(formatCreditRatio(4200000000, 10000000000, "en-US"), /\//);
	assert.equal(formatCreditRatio(undefined, 10, "en-US"), undefined);
});

// ── summarization ─────────────────────────────────────────────────────────

test("summarize puts the tightest short window on top and long window below", () => {
	const summary = mod.usageFormat.summarize([OPENCODE, DEEPSEEK]);
	assert.equal(summary.arcs[0].remaining, 80);
	assert.equal(summary.arcs[1].remaining, 12);
	assert.equal(summary.arcs[0].entry.window.key, "rolling");
	assert.equal(summary.arcs[1].entry.window.key, "weekly");
	assert.equal(summary.hasPercent, true);
	assert.equal(summary.exhausted, false);
});

test("summarize treats a reached limit as exhausted", () => {
	const summary = mod.usageFormat.summarize([{ ...OPENCODE, windows: [{ key: "weekly", kind: "percent", status: "rate-limited", usedPercent: 100 }] }]);
	assert.equal(summary.exhausted, true);
	assert.equal(summary.arcs[0].remaining, 0);
});

test("summarize falls back when only a monthly window exists", () => {
	const summary = mod.usageFormat.summarize([{ ...XIAOMI, status: "ok", windows: [{ key: "monthly", kind: "percent", usedPercent: 42 }] }]);
	assert.equal(summary.arcs[0].remaining, 58);
	assert.equal(summary.arcs.length, 1);
	assert.equal(summary.hasPercent, true);
});

test("summarize follows the independent ring slots across plans", () => {
	const deepseek = { id: "deepseek", kind: "deepseek-balance", label: "DeepSeek", status: "ok", windows: [{ key: "balance", kind: "amount", amount: 1, currency: "CNY" }] };
	const summary = mod.usageFormat.summarize([OPENCODE, deepseek], [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "opencode-go", metric: "monthly" }
	]);
	assert.equal(summary.arcs[0].remaining, 80);
	assert.equal(summary.arcs[1].remaining, 54);
	assert.equal(summary.arcs[0].entry.window.key, "rolling");
	assert.equal(summary.arcs[1].entry.window.key, "monthly");
	const balanceOnly = mod.usageFormat.summarize([OPENCODE, deepseek], [{ planId: "deepseek", metric: "balance" }]);
	assert.equal(balanceOnly.hasPercent, false);
	assert.equal(balanceOnly.hasAmount, true);
	assert.equal(balanceOnly.arcs[0].entry.kind, "amount");
});

test("summarize follows the configured window order (first two drive the ring)", () => {
	const reordered = {
		...OPENCODE,
		windows: [
			{ key: "monthly", kind: "percent", status: "ok", usedPercent: 46 },
			{ key: "rolling", kind: "percent", status: "ok", usedPercent: 20 },
			{ key: "weekly", kind: "percent", status: "ok", usedPercent: 88 }
		]
	};
	const summary = mod.usageFormat.summarize([reordered]);
	assert.equal(summary.arcs[0].remaining, 54);
	assert.equal(summary.arcs[1].remaining, 80);
	assert.equal(summary.arcs[0].entry.window.key, "monthly");
	assert.equal(summary.arcs[1].entry.window.key, "rolling");
});

test("plan section prints remaining percentages instead of used", () => {
	const tree = mod.planSection({ plan: OPENCODE, t: tr, localeTag: "zh-CN", store: fakeStore(), first: true });
	const texts = textsOf(tree);
	assert.ok(texts.includes("剩余 80%"));
	assert.ok(texts.includes("剩余 12%"));
	assert.ok(texts.includes("剩余 54%"));
	assert.ok(!texts.some((text) => text.includes("已用")));
});

test("summarize marks a balance-only set as having no percent", () => {
	const summary = mod.usageFormat.summarize([DEEPSEEK]);
	assert.equal(summary.hasPercent, false);
	assert.equal(summary.arcs[0].remaining, 0);
	assert.equal(summary.arcs.length, 1);
});

test("summaryText names the two arcs", () => {
	assert.match(mod.usageFormat.summaryText(mod.usageFormat.summarize([OPENCODE]), tr), /5h 80%/);
	assert.match(mod.usageFormat.summaryText(mod.usageFormat.summarize([OPENCODE]), tr), /周 12%/);
});

// ── anchors / visibility ──────────────────────────────────────────────────

test("cardAnchor clamps a 300px card inside a 390px viewport", () => {
	const anchor = mod.usageFormat.cardAnchor({ left: 10, right: 46, top: 700 }, { width: 390, height: 800 });
	assert.equal(anchor.left, 8);
	assert.equal(anchor.bottom, 106);
});

test("cardAnchor keeps the card inside a desktop viewport", () => {
	const anchor = mod.usageFormat.cardAnchor({ left: 120, right: 156, top: 900 }, { width: 1440, height: 1000 });
	assert.ok(anchor.left >= 8);
	assert.ok(anchor.left <= 1440 - 300 - 8);
	assert.equal(anchor.bottom, 106);
});

test("visiblePlans hides auto-discovered no-key plans but keeps configured ones", () => {
	const plans = mod.usageFormat.visiblePlans([
		{ id: "a", status: "ok" },
		{ id: "b", status: "no-key", source: "default" },
		{ id: "c", status: "no-key", source: "config" },
		{ id: "d", status: "no-cookie", setup: "xiaomi-cookie" }
	]);
	assert.deepEqual(plans.map((plan) => plan.id), ["a", "c", "d"]);
});

test("statusText localizes every known failure", () => {
	const { statusText } = mod.usageFormat;
	assert.equal(statusText({ status: "auth" }, tr), "凭据无效");
	assert.equal(statusText({ status: "no-cookie" }, tr), "需要控制台 Cookie");
	assert.equal(statusText({ status: "signed-out" }, tr), "未登录 DeepSeek 账号");
	assert.equal(statusText({ status: "account-error" }, trEn), "Account balance unavailable");
	assert.equal(statusText({ status: "ok" }, tr), null);
	assert.equal(statusText({ status: "shape" }, trEn), "Unrecognized response");
});

test("plan section explains how to fix a failing DeepSeek card", () => {
	const authTree = mod.planSection({ plan: { ...DEEPSEEK, status: "auth", windows: [] }, t: tr, localeTag: "zh-CN", store: fakeStore(), first: true });
	assert.ok(textsOf(authTree).includes("在 设置 → 模型 → DeepSeek 检查 API Key 后刷新。"));
	const signedOutTree = mod.planSection({ plan: { ...DEEPSEEK, status: "signed-out", windows: [] }, t: tr, localeTag: "zh-CN", store: fakeStore(), first: true });
	const texts = textsOf(signedOutTree);
	assert.ok(texts.includes("未登录 DeepSeek 账号"));
	assert.ok(texts.includes("在 设置 → 账号 登录 DeepSeek 后刷新。"));
});

// ── rendered footer ───────────────────────────────────────────────────────

test("display config card renders multi-select plans, metrics and the icon choice", () => {
	const tree = mod.displayConfigCard({
		t: tr,
		store: fakeStore({}),
		initialData: {
			status: "ready",
			error: null,
			plans: [
				{ id: "opencode-go", kind: "opencode-go", label: "OpenCode Go", metrics: ["rolling", "weekly", "monthly"] },
				{ id: "deepseek", kind: "deepseek-balance", label: "DeepSeek", metrics: ["balance"] }
			],
			selectedPlans: ["opencode-go", "deepseek"],
			ringCount: 2,
			ringLimit: 4,
			rings: {
				2: [
					{ planId: "opencode-go", metric: "rolling" },
					{ planId: "deepseek", metric: "balance" }
				]
			}
		},
		initialPreview: { status: "ready", plans: [OPENCODE, DEEPSEEK] }
	});
	const texts = textsOf(tree);
	for (const expected of ["显示内容", "显示套餐（多选）", "OpenCode Go", "DeepSeek", "圆环显示（单独设置）", "第 1 段", "第 2 段", "保存", "示例效果"]) {
		assert.ok(texts.includes(expected), `missing ${expected}; got ${texts.join(" | ")}`);
	}
	assert.ok(texts.some((text) => text.includes("5 小时")));
	assert.ok(texts.some((text) => text.includes("余额")));
	assert.ok(texts.some((text) => text.includes("每月")));
	const checkboxes = nodesWhere(tree, (node) => node.type === "input" && node.props.type === "checkbox");
	assert.equal(checkboxes.length, 2);
	const saveButton = nodesWhere(tree, (node) => node.type === "button" && node.props.children === "保存")[0];
	assert.ok(saveButton);
	assert.match(saveButton.props.style.color, /label-primary/);
	assert.match(saveButton.props.style.background, /bg-layer-3/);
});

test("summarize turns a balance slot with capacity into a ratio arc", () => {
	const summary = mod.usageFormat.summarize([DEEPSEEK], [{ planId: "deepseek", metric: "balance", capacity: 200 }]);
	assert.equal(summary.arcs[0].entry.kind, "amount");
	assert.equal(summary.arcs[0].entry.capacity, 200);
	assert.ok(Math.abs(summary.arcs[0].remaining - 55) < 0.001);
	assert.equal(summary.hasArc, true);
	const amountOnly = mod.usageFormat.summarize([DEEPSEEK], [{ planId: "deepseek", metric: "balance" }]);
	assert.equal(amountOnly.hasArc, false);
});

test("summarize falls back to the last good windows for the ring", () => {
	const failing = {
		...OPENCODE,
		status: "auth",
		windows: [],
		last: { windows: [{ key: "weekly", kind: "percent", status: "ok", usedPercent: 88, resetsAt: "2026-11-09T00:00:00.000Z" }], fetchedAt: 5 }
	};
	const summary = mod.usageFormat.summarize([failing], [{ planId: "opencode-go", metric: "weekly" }]);
	assert.equal(summary.arcs[0].entry.window.key, "weekly");
	assert.equal(summary.arcs[0].remaining, 12);
});

test("summarize keeps ring slot positions when the first metric is missing", () => {
	const summary = mod.usageFormat.summarize([OPENCODE], [
		{ planId: "opencode-go", metric: "missing" },
		{ planId: "opencode-go", metric: "weekly" }
	]);
	assert.equal(summary.arcs[0].entry, null);
	assert.equal(summary.arcs[0].remaining, 0);
	assert.equal(summary.arcs[1].entry.window.key, "weekly");
	assert.equal(summary.arcs[1].remaining, 12);
});

test("an exhausted arc does not mute the whole ring", () => {
	const plan = {
		...OPENCODE,
		windows: [
			{ key: "rolling", kind: "percent", status: "ok", usedPercent: 100 },
			{ key: "weekly", kind: "percent", status: "ok", usedPercent: 50 }
		]
	};
	const ring = [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "opencode-go", metric: "weekly" }
	];
	const summary = mod.usageFormat.summarize([plan], ring);
	assert.equal(summary.exhausted, true);
	assert.equal(summary.arcs[0].exhausted, true);
	assert.equal(summary.arcs[1].exhausted, false);
	assert.equal(summary.arcs[1].remaining, 50);
	const store = fakeStore({ plans: [plan], display: { plans: [{ id: "opencode-go" }], ring }, status: "ok" });
	const tree = mod.usageFooterAction({ store, t: tr });
	const button = nodesWhere(tree, (node) => node.type === "button")[0];
	assert.equal(button.props.style.opacity, undefined);
});

test("previewURL encodes the unsaved selection for a one-shot probe", () => {
	const url = mod.usageFormat.previewURL(["opencode-go", "deepseek"], [
		{ planId: "deepseek", metric: "balance", capacity: 200 },
		{ planId: "opencode-go", metric: "rolling" }
	]);
	const parsed = new URL(url, "http://localhost");
	assert.equal(parsed.pathname, "/dsh-token-plan-usage/usage");
	assert.equal(parsed.searchParams.get("preview"), "1");
	assert.equal(parsed.searchParams.get("refresh"), "1");
	assert.equal(parsed.searchParams.get("plans"), "opencode-go,deepseek");
	assert.equal(parsed.searchParams.get("ring"), "deepseek::balance::200,opencode-go::rolling");
});

test("footer ring renders a currency glyph for a balance-only ring slot", () => {
	const store = fakeStore({
		plans: [DEEPSEEK],
		display: { plans: [{ id: "deepseek", windows: ["balance"] }], ring: [{ planId: "deepseek", metric: "balance" }] },
		status: "ok"
	});
	const tree = mod.usageFooterAction({ store, t: tr });
	assert.ok(textsOf(tree).includes("¥"));
});

test("display config card renders its loading shell", () => {
	const tree = mod.displayConfigCard({ t: tr, store: fakeStore({ plans: [OPENCODE] }) });
	const texts = textsOf(tree);
	assert.ok(texts.includes("显示内容"));
	assert.ok(texts.includes("读取配置…"));
});

test("footer action renders a labeled ring with the right expanded state", () => {
	const store = fakeStore({ plans: [OPENCODE], status: "ok" });
	const tree = mod.usageFooterAction({ store, t: tr });
	const buttons = nodesWhere(tree, (node) => node.type === "button");
	assert.equal(buttons.length, 1);
	assert.match(buttons[0].props["aria-label"], /Token 用量/);
	assert.match(buttons[0].props["aria-label"], /5h 80%/);
	assert.equal(buttons[0].props["aria-expanded"], "false");
	assert.equal(nodesWhere(tree, (node) => node.props?.["data-tpu"] === "ring").length, 1);
});

test("footer action reports an open card", () => {
	const store = fakeStore({ plans: [OPENCODE], open: true, anchor: { left: 8, bottom: 100 } });
	const tree = mod.usageFooterAction({ store, t: tr });
	const button = nodesWhere(tree, (node) => node.type === "button")[0];
	assert.equal(button.props["aria-expanded"], "true");
});

test("activating the ring anchors the card above the trigger instead of at its viewport bottom", () => {
	const node = {
		getBoundingClientRect: () => ({ left: 10, right: 46, top: 800, bottom: 836, width: 36, height: 36 })
	};
	const { mod: clickMod } = loadBundle({ refNode: node });
	const calls = [];
	const store = {
		...fakeStore({ plans: [OPENCODE] }),
		toggle: (anchor) => {
			calls.push(anchor);
		}
	};
	const tree = clickMod.usageFooterAction({ store, t: tr });
	const button = nodesWhere(tree, (item) => item.type === "button")[0];
	button.props.onClick({ preventDefault() {}, stopPropagation() {} });
	assert.deepEqual(calls[0], { left: 8, bottom: 106 });
});

test("footer placement effect runs without throwing and falls back when the account row is absent", () => {
	const saved = {
		window: globalThis.window,
		document: globalThis.document,
		MutationObserver: globalThis.MutationObserver
	};
	globalThis.window = {
		innerWidth: 1440,
		innerHeight: 900,
		addEventListener: () => {},
		removeEventListener: () => {}
	};
	globalThis.document = {
		body: {},
		querySelectorAll: () => []
	};
	globalThis.MutationObserver = undefined;
	try {
		const { mod: effectMod } = loadBundle({ executeEffects: true });
		const store = fakeStore({ plans: [OPENCODE], status: "ok" });
		// The effect calls the account-row measurement during mount. A missing
		// helper or a DOM shape the effect does not guard would throw here; the
		// fallback must keep the trigger renderable instead.
		const tree = effectMod.usageFooterAction({ store, t: tr });
		assert.equal(nodesWhere(tree, (node) => node.type === "button").length, 1);
	} finally {
		if (saved.window === undefined) delete globalThis.window;
		else globalThis.window = saved.window;
		if (saved.document === undefined) delete globalThis.document;
		else globalThis.document = saved.document;
		if (saved.MutationObserver === undefined) delete globalThis.MutationObserver;
		else globalThis.MutationObserver = saved.MutationObserver;
	}
});

// ── rendered card ─────────────────────────────────────────────────────────

test("card renders every plan, its windows and the Xiaomi setup affordance", () => {
	const store = fakeStore({
		plans: [OPENCODE, XIAOMI, DEEPSEEK],
		open: true,
		anchor: { left: 20, bottom: 120 },
		status: "ok",
		fetchedAt: Date.parse("2026-11-07T13:30:00.000Z")
	});
	const tree = mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" });
	const texts = textsOf(tree);
	for (const expected of ["OpenCode Go", "Xiaomi MiMo", "DeepSeek", "剩余 80%", "剩余 12%", "剩余 54%", "需要控制台 Cookie", "设置 Cookie", "余额"]) {
		assert.ok(texts.includes(expected), `missing ${expected}; got ${texts.join(" | ")}`);
	}
	const cards = nodesWhere(tree, (node) => node.props?.["data-tpu"] === "card");
	assert.equal(cards.length, 1);
	assert.equal(cards[0].props.id, "dsh-token-plan-usage-card");
	assert.equal(cards[0].props.role, "group");
});

test("card shows the empty state when every plan is hidden", () => {
	const store = fakeStore({ plans: [{ id: "a", status: "no-key", source: "default" }], open: true, anchor: { left: 8, bottom: 100 } });
	const tree = mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" });
	assert.ok(textsOf(tree).includes("没有可显示的 token plan"));
});

test("card never renders a raw secret from the error channel", () => {
	const store = fakeStore({
		plans: [{ ...OPENCODE, status: "auth", windows: [], error: "Bearer sk-super-secret" }],
		open: true,
		anchor: { left: 8, bottom: 100 },
		status: "error",
		error: "network down"
	});
	const tree = mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" });
	const serialized = JSON.stringify(textsOf(tree));
	assert.ok(!serialized.includes("sk-super-secret"));
	assert.ok(textsOf(tree).includes("凭据无效"));
});

test("card shows last-good rows while a plan is failing", () => {
	const plan = {
		...OPENCODE,
		status: "auth",
		windows: [],
		last: { windows: [{ key: "weekly", kind: "percent", usedPercent: 12, resetsAt: "2026-11-09T00:00:00.000Z" }], fetchedAt: 5 }
	};
	const store = fakeStore({ plans: [plan], open: true, anchor: { left: 8, bottom: 100 } });
	const tree = mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" });
	const texts = textsOf(tree);
	assert.ok(texts.includes("剩余 88%"));
	assert.ok(texts.includes("凭据无效 · 上次读数"));
});

test("card is absent when closed but still renders a hover tip", () => {
	const store = fakeStore({ plans: [OPENCODE], open: false, tip: { arc: "top", text: "OpenCode Go · 5 小时 剩余 80%", left: 10, bottom: 40 } });
	const tree = mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" });
	assert.equal(nodesWhere(tree, (node) => node.props?.["data-tpu"] === "card").length, 0);
	const tips = nodesWhere(tree, (node) => node.props?.["data-tpu"] === "tip");
	assert.equal(tips.length, 1);
	assert.equal(tips[0].props.children, "OpenCode Go · 5 小时 剩余 80%");
});

// ── ring segments (1–4) ───────────────────────────────────────────────────

const THREE_SLOTS = [
	{ planId: "opencode-go", metric: "rolling" },
	{ planId: "opencode-go", metric: "weekly" },
	{ planId: "opencode-go", metric: "monthly" }
];
const FOUR_SLOTS = [...THREE_SLOTS, { planId: "deepseek", metric: "balance", capacity: 200 }];

test("ringArcPaths keeps the original two-segment halves exactly", () => {
	assert.deepEqual(mod.usageFormat.ringArcPaths(2), [mod.usageFormat.RING_UP, mod.usageFormat.RING_DOWN]);
});

test("ringArcPaths yields one path per segment for 1 to 4 segments", () => {
	for (const count of [1, 2, 3, 4]) {
		assert.equal(mod.usageFormat.ringArcPaths(count).length, count, `count ${count}`);
	}
	const [full] = mod.usageFormat.ringArcPaths(1);
	assert.match(full, /^M14 3\.5 A10\.5 10\.5 0 1 1 14 24\.5 A10\.5 10\.5 0 1 1 14 3\.5$/);
});

test("three and four segments are evenly spaced arcs with fixed gaps", () => {
	for (const count of [3, 4]) {
		for (const path of mod.usageFormat.ringArcPaths(count)) {
			assert.match(path, /^M[\d.-]+ [\d.-]+ A10\.5 10\.5 0 [01] 1 [\d.-]+ [\d.-]+$/, path);
		}
	}
	// The first arc starts left of centre, so it is centred on the top of the ring.
	const [first] = mod.usageFormat.ringArcPaths(3);
	assert.ok(Number(first.match(/^M([\d.-]+) /)[1]) < 14);
});

test("summarize returns one arc per segment and keeps missing positions empty", () => {
	const three = mod.usageFormat.summarize([OPENCODE], THREE_SLOTS);
	assert.equal(three.arcs.length, 3);
	assert.equal(three.arcs[0].remaining, 80);
	assert.equal(three.arcs[2].remaining, 54);

	const gap = mod.usageFormat.summarize([OPENCODE], [
		{ planId: "opencode-go", metric: "missing" },
		{ planId: "opencode-go", metric: "weekly" },
		{ planId: "opencode-go", metric: "monthly" }
	]);
	assert.equal(gap.arcs[0].entry, null);
	assert.equal(gap.arcs[1].remaining, 12);
	assert.equal(gap.arcs[2].remaining, 54);
});

test("summarize handles four segments with a balance ratio in the last slot", () => {
	const summary = mod.usageFormat.summarize([OPENCODE, DEEPSEEK], FOUR_SLOTS);
	assert.equal(summary.arcs.length, 4);
	assert.ok(Math.abs(summary.arcs[3].remaining - 55) < 0.001);
	const onlyAmount = mod.usageFormat.summarize([DEEPSEEK], [{ planId: "deepseek", metric: "balance" }]);
	assert.equal(onlyAmount.amountEntry.kind, "amount");
	assert.equal(onlyAmount.hasArc, false);
});

test("the footer ring draws one value arc per configured segment", () => {
	for (const count of [1, 3, 4]) {
		const slots = FOUR_SLOTS.slice(0, count);
		const store = fakeStore({ plans: [OPENCODE, DEEPSEEK], display: { plans: ["opencode-go"], ringCount: count, ring: slots }, status: "ok" });
		const tree = mod.usageFooterAction({ store, t: tr });
		const ring = nodesWhere(tree, (node) => node.props?.["data-tpu"] === "ring")[0];
		// Each segment draws its own path geometry; the centre mark adds none.
		const drawn = new Set(nodesWhere(ring, (node) => node.type === "path").map((node) => node.props.d));
		assert.equal(drawn.size, count, `count ${count}`);
	}
});

test("the config card shows one row per segment and disables counts beyond the pool", () => {
	const tree = mod.displayConfigCard({
		t: tr,
		store: fakeStore({}),
		initialData: {
			status: "ready",
			error: null,
			plans: [
				{ id: "opencode-go", kind: "opencode-go", label: "OpenCode Go", metrics: ["rolling", "weekly", "monthly"] }
			],
			selectedPlans: ["opencode-go"],
			ringCount: 3,
			ringLimit: 3,
			rings: { 3: THREE_SLOTS }
		},
		initialPreview: { status: "empty", plans: [] }
	});
	const texts = textsOf(tree);
	assert.ok(texts.includes("第 1 段") && texts.includes("第 3 段"));
	assert.ok(!texts.includes("第 4 段"));
	const four = nodesWhere(tree, (node) => node.type === "button" && node.props.children === "4")[0];
	assert.equal(four.props.disabled, true);
	const three = nodesWhere(tree, (node) => node.type === "button" && node.props.children === "3")[0];
	assert.equal(three.props["aria-pressed"], "true");
});
