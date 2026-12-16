import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// The client half is a hand-authored module-loader bundle. Loading it with
// stub React modules is the only way to exercise its pure formatting and the
// rendered tree without a browser.
const BUNDLE = new URL("../lib/client.js", import.meta.url);

function loadBundle({ executeEffects = false, refNode = null, hookState = null, runEffects = executeEffects } = {}) {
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
					useState: hookState === null
						? (initial) => [typeof initial === "function" ? initial() : initial, () => {}]
						: hookState,
					useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
					useEffect: runEffects ? (fn) => { fn(); } : () => {},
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

// A second instance whose useState records updates, so the config card's state
// patches can be inspected without a browser. Created lazily per test so the
// captured state never leaks between tests.
function loadCapturingBundle({ runEffects = false } = {}) {
	// One slot per hook, keyed by that hook's call order in a render pass, so a
	// changed hook order never lets two hooks share or overwrite one value.
	const slots = [];
	let cursor = 0;
	const renderStart = () => {
		cursor = 0;
	};
	const useState = (initial) => {
		const index = cursor;
		cursor += 1;
		if (slots[index] === undefined) slots[index] = typeof initial === "function" ? initial() : initial;
		const set = (next) => {
			const candidate = typeof next === "function" ? next(slots[index]) : next;
			// The card's own load() may answer with an error state while the bundle
			// has no host route; keep the seeded value so a swap can be inspected.
			if (candidate === null || candidate === undefined) return;
			slots[index] = candidate;
		};
		return [slots[index], set];
	};
	// Effects are skipped: the card loads from the host on mount, which would
	// replace the seeded state with a loading placeholder.
	const loaded = loadBundle({ runEffects, hookState: useState });
	return {
		mod: loaded.mod,
		FRAGMENT: loaded.FRAGMENT,
		renderStart,
		reset: () => {
			slots.length = 0;
			cursor = 0;
		},
		// The card's data state is its first useState; that is the one under test.
		getState: () => slots[0]
	};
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

function walk(node, visit, fragment = FRAGMENT) {
	if (Array.isArray(node)) {
		for (const child of node) walk(child, visit);
		return;
	}
	if (node === null || typeof node !== "object") return;
	if (typeof node.type === "function") {
		walk(node.type(node.props), visit, fragment);
		return;
	}
	if (node.type === fragment) {
		walk(node.props.children, visit, fragment);
		return;
	}
	visit(node);
	walk(node.props?.children, visit, fragment);
}

function textsOf(tree) {
	const texts = [];
	walk(tree, (node) => {
		const children = node.props?.children;
		if (typeof children === "string" || typeof children === "number") texts.push(String(children));
	});
	return texts;
}

function nodesWhere(tree, predicate, fragment = FRAGMENT) {
	const found = [];
	walk(tree, (node) => {
		if (predicate(node)) found.push(node);
	}, fragment);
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

test("formatResetValue says 今天/明天 instead of a bare clock time", () => {
	const { formatResetValue, formatResetTitle } = mod.usageFormat;
	// Local instants: the day word is based on the local calendar day.
	const at = (hour, minute, day = 22, month = 10) => new Date(2026, month, day, hour, minute).toISOString();
	const now = new Date(2026, 10, 22, 14, 41).getTime();
	// A reset 17h away is TOMORROW 08:00, not a "08:00" that looks past.
	assert.equal(formatResetValue(at(8, 0, 23), now, "zh-CN", tr), "明天 08:00");
	assert.equal(formatResetValue(at(19, 41), now, "zh-CN", tr), "今天 19:41");
	assert.equal(formatResetValue(at(8, 0, 23), now, "en-GB", trEn), "Tomorrow 08:00");
	assert.equal(formatResetValue(at(19, 41), now, "en-GB", trEn), "Today 19:41");
	// Beyond a day it stays a date; the past says it is resetting.
	const expectedDate = new Intl.DateTimeFormat("zh-CN", { month: "short", day: "numeric" }).format(new Date(2026, 11, 3, 8, 0));
	assert.equal(formatResetValue(at(8, 0, 3, 11), now, "zh-CN", tr), expectedDate);
	assert.equal(formatResetValue(at(10, 0), now, "zh-CN", tr), "即将重置");
	assert.equal(formatResetValue("not a date", now, "zh-CN", tr), "—");
	// The hover title names the exact date and time.
	const title = formatResetTitle(at(8, 0, 23), "zh-CN");
	assert.match(title, /11月23日/);
	assert.match(title, /08:00/);
	assert.equal(formatResetTitle("not a date", "zh-CN"), undefined);
	// A bad locale tag must not change the shape of either string.
	assert.equal(formatResetValue(at(8, 0, 23), now, "not a locale", tr), "明天 08:00");
	assert.ok(formatResetTitle(at(8, 0, 23), "not a locale").length > 0);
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

test("summaryText is led by the ring slot name in ring order", () => {
	const text = mod.usageFormat.summaryText(mod.usageFormat.summarize([OPENCODE]), tr);
	// One item per ring slot, slot name first, in ring order (外环 then 内环).
	assert.ok(text.startsWith("外环 · 5 小时 剩余 80%"), text);
	assert.ok(text.endsWith("内环 · 每周 剩余 12%"), text);
	assert.ok(!text.includes("OpenCode Go"), "a single-plan ring does not repeat the plan name");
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
	for (const expected of ["显示内容", "显示套餐（多选）", "OpenCode Go", "DeepSeek", "圆环显示（单独设置）", "外环", "内环", "保存", "示例效果"]) {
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

test("a balance-only ring slot shows its label without a currency glyph", () => {
	const store = fakeStore({
		plans: [DEEPSEEK],
		display: { plans: ["deepseek"], ringCount: 1, ring: [{ planId: "deepseek", metric: "balance" }] },
		status: "ok"
	});
	const tree = mod.usageFooterAction({ store, t: tr });
	assert.ok(!textsOf(tree).includes("¥"));
	const button = nodesWhere(tree, (node) => node.type === "button")[0];
	assert.match(button.props["aria-label"], /余额/);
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
	assert.match(buttons[0].props["aria-label"], /外环 · 5 小时 剩余 80%/);
	assert.equal(buttons[0].props.title, undefined, "no native tooltip: the styled tip is the only one");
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

test("account placement prefers the settings.launcher slot and keeps the legacy fallback", () => {
	const saved = {
		window: globalThis.window,
		document: globalThis.document
	};
	const slot = {
		getBoundingClientRect: () => ({ left: 10, right: 250, top: 800, bottom: 840, width: 240, height: 40 })
	};
	let closestSelector = null;
	const trigger = {
		closest: (selector) => {
			closestSelector = selector;
			return selector === '[data-slot="settings.launcher"]' ? slot : null;
		},
		getBoundingClientRect: () => ({ left: 20, right: 60, top: 800, bottom: 840, width: 40, height: 40 })
	};
	globalThis.window = {
		innerWidth: 1440,
		innerHeight: 900,
		addEventListener: () => {},
		removeEventListener: () => {}
	};
	globalThis.document = {
		body: {},
		querySelectorAll: (selector) => selector === '[data-slot="settings.launcher"] button[aria-haspopup="menu"][data-collapsed]' ? [trigger] : []
	};
	try {
		const preferred = mod.usageFormat.measureAccountPlacement();
		assert.equal(closestSelector, '[data-slot="settings.launcher"]');
		assert.deepEqual(preferred, { right: 1202, top: 802 });

		globalThis.document.querySelectorAll = () => [];
		const fallback = mod.usageFormat.measureAccountPlacement();
		assert.deepEqual(fallback, { left: 12, bottom: 56, fallback: true });
	} finally {
		if (saved.window === undefined) delete globalThis.window;
		else globalThis.window = saved.window;
		if (saved.document === undefined) delete globalThis.document;
		else globalThis.document = saved.document;
	}
});

// ── rendered card ─────────────────────────────────────────────────────────

// The alert fixture: 5% remaining is under the default 10% threshold, exactly
// 10% is not (the comparison is strict).
const ALERT_PLAN = {
	...OPENCODE,
	windows: [
		{ key: "rolling", kind: "percent", status: "ok", usedPercent: 95, resetsAt: "2026-11-20T08:00:00.000Z" },
		{ key: "weekly", kind: "percent", status: "ok", usedPercent: 90, resetsAt: "2026-11-23T00:00:00.000Z" }
	]
};
const ALERT_RING = [
	{ planId: "opencode-go", metric: "rolling" },
	{ planId: "opencode-go", metric: "weekly" }
];

test("a remaining ratio under the alert threshold turns the ring arc red", () => {
	const summary = mod.usageFormat.summarize([ALERT_PLAN], ALERT_RING);
	const svg = mod.usageRing({ summary, muted: false, hovered: null, onHover: undefined, reduced: true, alert: { below: 10, color: "#ff0000" } });
	const fills = nodesWhere(svg, (node) => node.type === "circle" && node.props?.strokeOpacity === 0.95);
	assert.equal(fills.length, 2);
	assert.equal(fills[0].props.stroke, "#ff0000", "5% remaining is under the threshold");
	assert.equal(fills[1].props.stroke, "currentColor", "exactly 10% is not under the threshold");
	// Without a saved preference the ring falls back to 10% and the theme colour.
	const fallback = mod.usageRing({ summary, muted: false, hovered: null, onHover: undefined, reduced: true });
	const fallbackFills = nodesWhere(fallback, (node) => node.type === "circle" && node.props?.strokeOpacity === 0.95);
	assert.match(fallbackFills[0].props.stroke, /^var\(--dsw-alias-state-error-primary/);
	assert.equal(fallbackFills[1].props.stroke, "currentColor");
	// A saved threshold of 0 disables the warning entirely.
	const off = mod.usageRing({ summary, muted: false, hovered: null, onHover: undefined, reduced: true, alert: { below: 0, color: "#ff0000" } });
	const offFills = nodesWhere(off, (node) => node.type === "circle" && node.props?.strokeOpacity === 0.95);
	assert.ok(offFills.every((node) => node.props.stroke === "currentColor"));
});

test("card percentages follow the saved alert preference", () => {
	const store = fakeStore({
		plans: [ALERT_PLAN],
		display: { plans: ["opencode-go"], ringCount: 2, ring: ALERT_RING, alertBelow: 10, alertColor: "#ff0000" },
		open: true,
		anchor: { left: 20, bottom: 120 },
		status: "ok"
	});
	const tree = mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" });
	const values = nodesWhere(tree, (node) => node.type === "span" && node.props?.role === "cell" && node.props?.style?.fontWeight === 600);
	assert.equal(values.length, 2);
	assert.equal(values[0].props.style.color, "#ff0000", "5% remaining is under the threshold");
	assert.notEqual(values[1].props.style.color, "#ff0000", "exactly 10% stays neutral");
	assert.match(values[1].props.style.color, /^var\(--dsw-alias-label-primary/);
});

test("the config card edits the alert threshold and colour and saves them", async () => {
	const bodies = [];
	const original = globalThis.fetch;
	globalThis.fetch = async (url, init) => {
		if (init?.method === "POST") bodies.push(JSON.parse(init.body));
		return { ok: true, status: 200, json: async () => ({ ok: true, selected: {} }) };
	};
	try {
		const tree = mod.displayConfigCard({
			t: tr,
			store: fakeStore({}),
			initialData: {
				status: "ready",
				error: null,
				plans: [{ id: "opencode-go", kind: "opencode-go", label: "OpenCode Go", metrics: ["rolling", "weekly", "monthly"] }],
				selectedPlans: ["opencode-go"],
				ringCount: 2,
				ringLimit: 4,
				rings: { 2: ALERT_RING },
				alertBelow: 25,
				alertColor: "#00ff00"
			},
			initialPreview: { status: "empty", plans: [] }
		});
		const below = nodesWhere(tree, (node) => node.type === "input" && node.props?.["aria-label"] === "阈值 (%)")[0];
		assert.equal(below.props.value, "25", "the saved threshold fills the field");
		const color = nodesWhere(tree, (node) => node.type === "input" && node.props?.["aria-label"] === "颜色")[0];
		assert.equal(color.props.value, "#00ff00", "the saved colour fills the picker");
		const save = nodesWhere(tree, (node) => node.type === "button" && node.props.children === "保存")[0];
		await save.props.onClick();
		assert.equal(bodies.length, 1);
		assert.equal(bodies[0].alertBelow, 25);
		assert.equal(bodies[0].alertColor, "#00ff00");
	} finally {
		globalThis.fetch = original;
	}
});

test("a saved #rgb colour expands to the six-digit form the picker requires", () => {
	const tree = mod.displayConfigCard({
		t: tr,
		store: fakeStore({}),
		initialData: {
			status: "ready",
			error: null,
			plans: [{ id: "opencode-go", kind: "opencode-go", label: "OpenCode Go", metrics: ["rolling"] }],
			selectedPlans: ["opencode-go"],
			ringCount: 1,
			ringLimit: 4,
			rings: { 1: [{ planId: "opencode-go", metric: "rolling" }] },
			alertBelow: 10,
			alertColor: "#abc"
		},
		initialPreview: { status: "empty", plans: [] }
	});
	const color = nodesWhere(tree, (node) => node.type === "input" && node.props?.["aria-label"] === "颜色")[0];
	assert.equal(color.props.value, "#aabbcc");
});

test("editing the alert fields moves the config draft without saving", () => {
	const capturing = loadCapturingBundle();
	const tree = capturing.mod.displayConfigCard({
		t: translator(capturing.mod.dictionaries.zh),
		store: fakeStore({}),
		initialData: {
			status: "ready",
			error: null,
			plans: [{ id: "opencode-go", kind: "opencode-go", label: "OpenCode Go", metrics: ["rolling", "weekly", "monthly"] }],
			selectedPlans: ["opencode-go"],
			ringCount: 2,
			ringLimit: 4,
			rings: { 2: ALERT_RING.map((slot) => ({ ...slot })) }
		},
		initialPreview: { status: "empty", plans: [] }
	});
	const below = nodesWhere(tree, (node) => node.type === "input" && node.props?.["aria-label"] === "阈值 (%)", capturing.FRAGMENT)[0];
	below.props.onChange({ target: { value: "40" } });
	assert.equal(capturing.getState().alertBelow, 40);
	below.props.onChange({ target: { value: "999" } });
	assert.equal(capturing.getState().alertBelow, 100, "the draft clamps to 0..100");
	const color = nodesWhere(tree, (node) => node.type === "input" && node.props?.["aria-label"] === "颜色", capturing.FRAGMENT)[0];
	color.props.onChange({ target: { value: "#112233" } });
	assert.equal(capturing.getState().alertColor, "#112233");
	// The theme button clears the custom colour.
	const theme = nodesWhere(tree, (node) => node.type === "button" && node.props.children === "跟随主题", capturing.FRAGMENT)[0];
	theme.props.onClick();
	assert.equal(capturing.getState().alertColor, "");
});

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
	const store = fakeStore({ plans: [OPENCODE], open: false, tip: { text: "外环 · 5 小时 剩余 80%", left: 10, bottom: 40 } });
	const tree = mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" });
	assert.equal(nodesWhere(tree, (node) => node.props?.["data-tpu"] === "card").length, 0);
	const tips = nodesWhere(tree, (node) => node.props?.["data-tpu"] === "tip");
	assert.equal(tips.length, 1);
	assert.equal(tips[0].props.children, "外环 · 5 小时 剩余 80%");
});

// ── ring segments (1–4) ───────────────────────────────────────────────────

const THREE_SLOTS = [
	{ planId: "opencode-go", metric: "rolling" },
	{ planId: "opencode-go", metric: "weekly" },
	{ planId: "opencode-go", metric: "monthly" }
];
const FOUR_SLOTS = [...THREE_SLOTS, { planId: "deepseek", metric: "balance", capacity: 200 }];

const SMALL_SPEC = {
	1: [{ x: 14, y: 14, r: 11, w: 3.4 }],
	2: [{ x: 14, y: 14, r: 11.1, w: 2.8 }, { x: 14, y: 14, r: 6.6, w: 2.8 }],
	3: [{ x: 14, y: 14, r: 11.15, w: 2.25 }, { x: 14, y: 14, r: 7.3, w: 2.2 }, { x: 14, y: 14, r: 3.55, w: 2.0 }],
	4: [{ x: 7.5, y: 7.5, r: 4.55, w: 2.05 }, { x: 20.5, y: 7.5, r: 4.55, w: 2.05 }, { x: 7.5, y: 20.5, r: 4.55, w: 2.05 }, { x: 20.5, y: 20.5, r: 4.55, w: 2.05 }]
};
const LARGE_SPEC = {
	1: [{ x: 90, y: 90, r: 67, w: 14 }],
	2: [{ x: 90, y: 90, r: 67, w: 13 }, { x: 90, y: 90, r: 41, w: 13 }],
	3: [{ x: 90, y: 90, r: 68, w: 11 }, { x: 90, y: 90, r: 45, w: 10 }, { x: 90, y: 90, r: 22, w: 9.5 }],
	4: [{ x: 55, y: 55, r: 23.5, w: 9.5 }, { x: 125, y: 55, r: 23.5, w: 9.5 }, { x: 55, y: 125, r: 23.5, w: 9.5 }, { x: 125, y: 125, r: 23.5, w: 9.5 }]
};

test("ringSpec matches the reference geometry for every count (small)", () => {
	for (const count of [1, 2, 3, 4]) {
		assert.deepEqual(
			mod.usageFormat.ringSpec(count, false).map(({ x, y, r, w }) => ({ x, y, r, w })),
			SMALL_SPEC[count],
			`count ${count}`
		);
	}
});

test("ringSpec matches the reference geometry for every count (large)", () => {
	for (const count of [1, 2, 3, 4]) {
		assert.deepEqual(
			mod.usageFormat.ringSpec(count, true).map(({ x, y, r, w }) => ({ x, y, r, w })),
			LARGE_SPEC[count],
			`count ${count}`
		);
	}
});

test("one to three rings are concentric; four use the 2x2 corners in label order", () => {
	for (const count of [1, 2, 3]) {
		const centers = mod.usageFormat.ringSpec(count, false).map(({ x, y }) => `${x},${y}`);
		assert.deepEqual(new Set(centers), new Set(["14,14"]), `count ${count}`);
	}
	// Slot order is 左上, 右上, 左下, 右下.
	assert.deepEqual(mod.usageFormat.ringSpec(4, false).map(({ x, y }) => [x, y]), [[7.5, 7.5], [20.5, 7.5], [7.5, 20.5], [20.5, 20.5]]);
	// The rings shrink outward-in so the outermost ring is slot 0.
	const radii = mod.usageFormat.ringSpec(3, false).map(({ r }) => r);
	assert.deepEqual(radii, [...radii].sort((a, b) => b - a));
});

test("slot labels follow the reference for each count and locale", () => {
	assert.deepEqual(mod.usageFormat.ringSlotLabels(1, tr), ["圆环"]);
	assert.deepEqual(mod.usageFormat.ringSlotLabels(2, tr), ["外环", "内环"]);
	assert.deepEqual(mod.usageFormat.ringSlotLabels(3, tr), ["外环", "中环", "内环"]);
	assert.deepEqual(mod.usageFormat.ringSlotLabels(4, tr), ["左上", "右上", "左下", "右下"]);
	assert.deepEqual(mod.usageFormat.ringSlotLabels(1, trEn), ["Ring"]);
	assert.deepEqual(mod.usageFormat.ringSlotLabels(2, trEn), ["Outer", "Inner"]);
	assert.deepEqual(mod.usageFormat.ringSlotLabels(3, trEn), ["Outer", "Middle", "Inner"]);
	assert.deepEqual(mod.usageFormat.ringSlotLabels(4, trEn), ["Top left", "Top right", "Bottom left", "Bottom right"]);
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

test("every ring slot with a ratio draws a track, a hit area and a progress circle", () => {
	for (const count of [1, 3, 4]) {
		const slots = FOUR_SLOTS.slice(0, count);
		const store = fakeStore({ plans: [OPENCODE, DEEPSEEK], display: { plans: ["opencode-go"], ringCount: count, ring: slots }, status: "ok" });
		const tree = mod.usageFooterAction({ store, t: tr });
		const ring = nodesWhere(tree, (node) => node.props?.["data-tpu"] === "ring")[0];
		const shapes = nodesWhere(ring, (node) => node.type === "circle");
		const specs = mod.usageFormat.ringSpec(count, false);
		// Each slot: a track, a hit area, plus a progress circle when it has a ratio.
		assert.equal(shapes.length, specs.length * 3, `count ${count}`);
		const hits = shapes.filter((node) => node.props.stroke === "transparent");
		assert.equal(hits.length, specs.length);
		for (const hit of hits) {
			// Concentric slots share a centre, so identify those by hit width;
			// the 2×2 slots share a width, so identify those by centre.
			const spec = count === 4
				? specs.find((item) => item.x === hit.props.cx && item.y === hit.props.cy)
				: specs.find((item) => Math.abs(hit.props.strokeWidth - (item.w + 12)) < 1e-9);
			assert.ok(spec !== undefined, `count ${count}: no spec for this hit`);
			assert.ok(Math.abs(hit.props.strokeWidth - (spec.w + 12)) < 1e-9);
			assert.equal(typeof hit.props.onMouseEnter, "function");
		}
		// Progress circles start at 12 o'clock and their dash length is proportional
		// to the slot's remaining ratio over that circle's own circumference.
		const fills = shapes.filter((node) => typeof node.props.strokeDasharray === "string");
		assert.equal(fills.length, specs.length, `count ${count}: one progress circle per ratio slot`);
		for (const fill of fills) {
			assert.match(fill.props.transform, /^rotate\(-90 /);
			const [dash, circumference] = fill.props.strokeDasharray.split(" ").map(Number);
			const arc = mod.usageFormat.summarize([OPENCODE, DEEPSEEK], slots).arcs;
			// Compare in arc length: the dash is rounded to two decimals, the
			// circumference carries its own rounding.
			assert.ok(
				arc.some((entry) => entry.hasArc === true && Math.abs((entry.remaining * circumference) / 100 - dash) < 0.01),
				`count ${count}: dash ${dash} on ${circumference} matches no slot ratio`
			);
		}
	}
});

test("a balance slot without a full amount draws only its track", () => {
	const noCapacity = [{ planId: "deepseek", metric: "balance" }];
	const store = fakeStore({ plans: [DEEPSEEK], display: { plans: ["deepseek"], ringCount: 1, ring: noCapacity }, status: "ok" });
	const tree = mod.usageFooterAction({ store, t: tr });
	const ring = nodesWhere(tree, (node) => node.props?.["data-tpu"] === "ring")[0];
	const circles = nodesWhere(ring, (node) => node.type === "circle");
	// track + hit area only: no progress circle
	assert.equal(circles.length, 2);
	const withCapacity = [{ planId: "deepseek", metric: "balance", capacity: 200 }];
	const store2 = fakeStore({ plans: [DEEPSEEK], display: { plans: ["deepseek"], ringCount: 1, ring: withCapacity }, status: "ok" });
	const tree2 = mod.usageFooterAction({ store: store2, t: tr });
	const ring2 = nodesWhere(tree2, (node) => node.props?.["data-tpu"] === "ring")[0];
	assert.equal(nodesWhere(ring2, (node) => node.type === "circle").length, 3);
});

test("the ring has no centre glyph any more", () => {
	const store = fakeStore({ plans: [DEEPSEEK], display: { plans: ["deepseek"], ringCount: 1, ring: [{ planId: "deepseek", metric: "balance" }] }, status: "ok" });
	const tree = mod.usageFooterAction({ store, t: tr });
	const ring = nodesWhere(tree, (node) => node.props?.["data-tpu"] === "ring")[0];
	assert.equal(nodesWhere(ring, (node) => node.type === "text").length, 0);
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
	// Three slots name 外环 / 中环 / 内环, never a fourth row.
	assert.ok(texts.includes("外环") && texts.includes("中环") && texts.includes("内环"));
	const four = nodesWhere(tree, (node) => node.type === "button" && node.props.children === "4")[0];
	assert.equal(four.props.disabled, true);
	const three = nodesWhere(tree, (node) => node.type === "button" && node.props.children === "3")[0];
	assert.equal(three.props["aria-pressed"], "true");
	// Duplicate metrics are swapped, not disabled.
	const options = nodesWhere(tree, (node) => node.type === "option");
	assert.ok(options.every((node) => node.props.disabled === undefined));
});

// ── reset labels, slot badges, swap ───────────────────────────────────────

test("a rate-limited window shows when it resets instead of only 已达限额", () => {
	// PlanSection reads the wall clock, so the reset must sit in the future.
	const resetsAt = new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString();
	const plan = {
		...OPENCODE,
		windows: [{ key: "weekly", kind: "percent", status: "rate-limited", usedPercent: 100, resetsAt }]
	};
	const tree = mod.planSection({ plan, t: tr, localeTag: "zh-CN", store: fakeStore(), first: true });
	const texts = textsOf(tree);
	assert.ok(!texts.includes("已达限额"), "a usable reset instant must replace 已达限额");
	// The reset column prints the formatted reset instant, not a placeholder.
	const expected = mod.usageFormat.formatResetValue(resetsAt, Date.now(), "zh-CN", tr);
	assert.notEqual(expected, "—");
	assert.ok(expected !== null && expected.length > 0);
	assert.ok(texts.includes(expected), `expected the reset wording ${expected}; got ${texts.join(" | ")}`);
	const cells = nodesWhere(tree, (node) => node.props?.role === "cell");
	const resetCell = cells.find((node) => node.props?.children === expected);
	assert.ok(resetCell !== undefined, "the reset cell carries the formatted instant");
	assert.equal(typeof resetCell.props.title, "string", "the exact instant stays in the tooltip");
});

test("a rate-limited window without a usable reset instant falls back to 已达限额", () => {
	const plan = {
		...OPENCODE,
		windows: [
			{ key: "weekly", kind: "percent", status: "rate-limited", usedPercent: 100 },
			{ key: "monthly", kind: "percent", status: "rate-limited", usedPercent: 100, resetsAt: "not a date" }
		]
	};
	const tree = mod.planSection({ plan, t: tr, localeTag: "zh-CN", store: fakeStore(), first: true });
	const texts = textsOf(tree);
	assert.equal(texts.filter((text) => text === "已达限额").length, 2);
});

test("a window resetting within a day shows the clock time, expired keeps 套餐已过期", () => {
	const soon = new Date(Date.now() + 90 * 60 * 1000).toISOString();
	const plan = {
		...OPENCODE,
		windows: [
			{ key: "rolling", kind: "percent", status: "rate-limited", usedPercent: 100, resetsAt: soon },
			{ key: "monthly", kind: "percent", status: "expired", usedPercent: 10, resetsAt: soon }
		]
	};
	const tree = mod.planSection({ plan, t: tr, localeTag: "zh-CN", store: fakeStore(), first: true });
	const texts = textsOf(tree);
	assert.ok(texts.includes("套餐已过期"));
	assert.ok(!texts.includes("已达限额"));
	assert.ok(texts.some((text) => /\d{1,2}:\d{2}/.test(text)), `expected a clock time; got ${texts.join(" | ")}`);
});

// A badge is the 14px circular chip that marks a ring position.
const isSlotTag = (node) => node.type === "span" && node.props?.style?.height === 15 && node.props?.style?.borderRadius === 4 && node.props?.style?.fontSize === 10;

test("card rows carry a slot-name tag after the metric name only when the metric is on the ring", () => {
	const store = fakeStore({
		plans: [OPENCODE, DEEPSEEK],
		display: { plans: ["opencode-go", "deepseek"], ringCount: 2, ring: [
			{ planId: "opencode-go", metric: "monthly" },
			{ planId: "deepseek", metric: "balance" }
		] },
		open: true,
		anchor: { left: 20, bottom: 120 },
		status: "ok"
	});
	const tree = mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" });
	const tags = nodesWhere(tree, isSlotTag);
	// Three OpenCode windows plus DeepSeek balance, but only two are on the ring.
	assert.equal(tags.length, 2, `expected 2 tags, got ${tags.length}`);
	assert.deepEqual(tags.map((node) => node.props.children), ["外环", "内环"]);
	for (const tag of tags) assert.ok(!/\d/.test(String(tag.props.children)), "no numbers: the ring has none");
	// The metric label text stays the cell's first visual element; the tag follows
	// it, so the label column keeps one shared left edge.
	for (const [title, name, slot] of [["每月", "每月", "外环"], ["余额", "余额", "内环"]]) {
		const cell = nodesWhere(tree, (node) => node.type === "span" && node.props?.role === "cell" && node.props?.title === title)[0];
		assert.ok(cell, `no label cell for ${title}`);
		assert.equal(cell.props.children[0].props.children, name, "the metric name comes first");
		assert.equal(cell.props.children[1].props.children, slot, "the slot tag follows the name");
	}
});

test("slot tags follow the ring order, not the card row order", () => {
	// The card lists OpenCode first, but the ring puts DeepSeek balance in slot 1.
	const store = fakeStore({
		plans: [OPENCODE, DEEPSEEK],
		display: { plans: ["opencode-go", "deepseek"], ringCount: 2, ring: [
			{ planId: "deepseek", metric: "balance" },
			{ planId: "opencode-go", metric: "rolling" }
		] },
		open: true,
		anchor: { left: 20, bottom: 120 },
		status: "ok"
	});
	const tree = mod.usageCardLayer({ store, t: tr, getLocale: () => "zh-CN" });
	// Tags appear in card row order but each names its ring slot: the balance row
	// is rendered last yet occupies slot 1 (外环).
	assert.deepEqual(nodesWhere(tree, isSlotTag).map((node) => node.props.children), ["内环", "外环"]);
	const texts = textsOf(tree);
	assert.ok(texts.indexOf("5 小时") < texts.lastIndexOf("余额"));
});

test("each config row renders its own mini glyph and a full-amount field for a balance", () => {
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
			rings: { 2: [{ planId: "opencode-go", metric: "rolling" }, { planId: "deepseek", metric: "balance", capacity: 200 }] }
		},
		initialPreview: { status: "empty", plans: [] }
	});
	// One 28px mini glyph per slot.
	const glyphs = nodesWhere(tree, (node) => node.type === "svg" && node.props?.width === 28);
	assert.equal(glyphs.length, 2);
	for (const glyph of glyphs) assert.equal(nodesWhere(glyph, (node) => node.type === "circle").length >= 2, true);
	// Only the balance slot offers a full-amount field, prefilled from the config.
	const numberInputs = nodesWhere(tree, (node) => node.type === "input" && node.props?.type === "number");
	const capacity = numberInputs.filter((node) => node.props["aria-label"] === "满额");
	assert.equal(capacity.length, 1);
	assert.equal(capacity[0].props.value, 200);
});

test("choosing a metric another slot already uses swaps the two slots", () => {
	// Duplicates swap rather than being rejected: the two slots trade metrics.
	const capturing = loadCapturingBundle();
	const t = translator(capturing.mod.dictionaries.zh);
	const plans = [
		{ id: "opencode-go", kind: "opencode-go", label: "OpenCode Go", metrics: ["rolling", "weekly", "monthly"] },
		{ id: "deepseek", kind: "deepseek-balance", label: "DeepSeek", metrics: ["balance"] }
	];
	const slots = [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "opencode-go", metric: "weekly" },
		{ planId: "opencode-go", metric: "monthly" }
	];
	const tree = capturing.mod.displayConfigCard({
		t,
		store: fakeStore({}),
		initialData: {
			status: "ready",
			error: null,
			plans,
			selectedPlans: ["opencode-go"],
			ringCount: 3,
			ringLimit: 3,
			rings: { 3: slots.map((slot) => ({ ...slot })) }
		},
		initialPreview: { status: "empty", plans: [] }
	});
	const selects = nodesWhere(tree, (node) => node.type === "select", capturing.FRAGMENT);
	assert.equal(selects.length, 3);
	assert.ok(nodesWhere(tree, (node) => node.type === "option", capturing.FRAGMENT).every((node) => node.props.disabled === undefined));
	// Slot 0 picks the metric slot 1 already shows, so the two trade metrics.
	selects[0].props.onChange({ target: { value: "opencode-go::weekly" } });
	const data = capturing.getState();
	// Guard against hook reordering: the captured slot must be the card's data state.
	assert.equal(data.status, "ready");
	assert.deepEqual(Object.keys(data).sort(), ["alertBelow", "alertColor", "error", "plans", "ringCount", "ringLimit", "rings", "selectedPlans", "status"]);
	assert.deepEqual(data.rings["3"].map((slot) => slot.metric), ["weekly", "rolling", "monthly"]);

	// A balance swapped into another slot keeps its full amount.
	const again = loadCapturingBundle();
	const tree2 = again.mod.displayConfigCard({
		t: translator(again.mod.dictionaries.zh),
		store: fakeStore({}),
		initialData: {
			status: "ready",
			error: null,
			plans,
			selectedPlans: ["opencode-go", "deepseek"],
			ringCount: 2,
			ringLimit: 4,
			rings: { 2: [{ planId: "opencode-go", metric: "rolling" }, { planId: "deepseek", metric: "balance", capacity: 200 }] }
		},
		initialPreview: { status: "empty", plans: [] }
	});
	const selects2 = nodesWhere(tree2, (node) => node.type === "select", again.FRAGMENT);
	selects2[0].props.onChange({ target: { value: "deepseek::balance" } });
	assert.deepEqual(
		again.getState().rings["2"].map((slot) => `${slot.planId}:${slot.metric}:${slot.capacity ?? "-"}`),
		["deepseek:balance:200", "opencode-go:rolling:-"]
	);
});

// ── mini glyph, fallback probe, hover slot name ───────────────────────────

test("the mini glyph draws every slot's progress, focus bright and the rest dim", () => {
	const glyph = mod.ringGlyph({ count: 2, index: 0, fills: [80, 12] });
	const circles = nodesWhere(glyph, (node) => node.type === "circle");
	// Two tracks and two progress circles: every slot shows its own ratio.
	const tracks = circles.filter((node) => node.props.strokeDasharray === undefined);
	const fills = circles.filter((node) => typeof node.props.strokeDasharray === "string");
	assert.equal(tracks.length, 2);
	assert.equal(fills.length, 2);
	// Slot 0 is focused: its track and arc are bright; slot 1 is dimmed.
	assert.deepEqual(tracks.map((node) => node.props.strokeOpacity), [0.16, 0.1]);
	assert.deepEqual(fills.map((node) => node.props.strokeOpacity), [0.95, 0.45]);
	// Each dash is that slot's own ratio, in order.
	const expected = [80, 12];
	for (const [index, fill] of fills.entries()) {
		const [dash, circumference] = fill.props.strokeDasharray.split(" ").map(Number);
		assert.ok(Math.abs((dash / circumference) * 100 - expected[index]) < 0.1, `slot ${index}: ${dash}/${circumference}`);
	}
});

test("a slot without a ratio draws a track only while its neighbour keeps its arc", () => {
	const glyph = mod.ringGlyph({ count: 2, index: 1, fills: [80, null] });
	const circles = nodesWhere(glyph, (node) => node.type === "circle");
	// One track per slot, and an arc only for the slot that has a ratio.
	assert.equal(circles.length, 3);
	const arcs = circles.filter((node) => typeof node.props.strokeDasharray === "string");
	assert.equal(arcs.length, 1);
	assert.equal(arcs[0].props.r, mod.usageFormat.ringSpec(2, false)[0].r);
});

test("the config load reads the cached usage snapshot without forcing a refresh, and feeds the glyph fallback", async () => {
	const capturing = loadCapturingBundle({ runEffects: true });
	const calls = [];
	const ring = [{ planId: "opencode-go", metric: "rolling" }, { planId: "deepseek", metric: "balance", capacity: 200 }];
	const fetchStub = async (url) => {
		calls.push(String(url));
		const isConfig = String(url).startsWith("/dsh-token-plan-usage/config");
		return {
			ok: true,
			status: 200,
			json: async () => (isConfig
				? {
					ok: true,
					ringLimit: 4,
					plans: [
						{ id: "opencode-go", kind: "opencode-go", label: "OpenCode Go", metrics: ["rolling", "weekly", "monthly"] },
						{ id: "deepseek", kind: "deepseek-balance", label: "DeepSeek", metrics: ["balance"] }
					],
					selected: { plans: ["opencode-go"], ringCount: 2, ring, rings: { 2: ring } }
				}
				// The full probe carries every plan, including the unchecked DeepSeek.
				: { ok: true, plans: [OPENCODE, DEEPSEEK], display: { ring } })
		};
	};
	const original = globalThis.fetch;
	globalThis.fetch = fetchStub;
	let tree;
	try {
		tree = capturing.mod.displayConfigCard({
			t: translator(capturing.mod.dictionaries.zh),
			store: fakeStore({}),
			initialData: null,
			initialPreview: { status: "empty", plans: [] }
		});
	} finally {
		globalThis.fetch = original;
	}
	const usageCalls = calls.filter((url) => String(url).startsWith("/dsh-token-plan-usage/usage"));
	assert.equal(usageCalls.length, 1);
	const probe = usageCalls[0];
	assert.ok(!probe.includes("refresh=1"), `the load probe must use the cache: ${probe}`);
	// The load probe must not force a refresh; only the draft preview may.
	assert.ok(usageCalls.every((url) => !url.includes("refresh=1")), usageCalls.join(" | "));
	// The card rendered from the config answer (the component itself was invoked,
	// so re-render it once the probe has landed).
	const rendered = capturing.mod.displayConfigCard({
		t: translator(capturing.mod.dictionaries.zh),
		store: fakeStore({}),
		initialData: {
			status: "ready",
			error: null,
			plans: [
				{ id: "opencode-go", kind: "opencode-go", label: "OpenCode Go", metrics: ["rolling", "weekly", "monthly"] },
				{ id: "deepseek", kind: "deepseek-balance", label: "DeepSeek", metrics: ["balance"] }
			],
			selectedPlans: ["opencode-go"],
			ringCount: 2,
			ringLimit: 4,
			rings: { 2: ring }
		},
		initialPreview: { status: "empty", plans: [] }
	});
	const glyphs = nodesWhere(rendered, (node) => node.type === "svg" && node.props?.width === 28);
	assert.equal(glyphs.length, 2);
});

test("slot ratios merge per slot so an unchecked ring plan still gets a reading", () => {
	const ring = [{ planId: "opencode-go", metric: "rolling" }, { planId: "deepseek", metric: "balance", capacity: 200 }];
	// The preview only probed the checked plan: slot 1 has no ratio there.
	const previewSummary = mod.usageFormat.summarize([OPENCODE], ring);
	assert.equal(previewSummary.arcs[0].hasArc, true);
	assert.equal(previewSummary.arcs[1].hasArc, false);
	// The full probe includes the unchecked DeepSeek balance (110 / 200 = 55%).
	const merged = mod.mergedSlotFills(previewSummary, [OPENCODE, DEEPSEEK], ring);
	assert.equal(merged.length, 2);
	assert.equal(merged[0], 80, "the checked slot keeps the preview reading");
	assert.ok(Math.abs(merged[1] - 55) < 0.001, `the unchecked slot falls back to the probe, got ${merged[1]}`);
	// With no probe at all the slot stays empty rather than inventing a ratio.
	assert.deepEqual(mod.mergedSlotFills(previewSummary, [], ring), [80, null]);
});

test("the ring shows one tooltip listing every slot, led by the slot name", () => {
	const tips = [];
	const store = fakeStore({ plans: [OPENCODE], display: { plans: ["opencode-go"], ringCount: 2, ring: [{ planId: "opencode-go", metric: "rolling" }, { planId: "opencode-go", metric: "weekly" }] }, status: "ok" });
	store.setTip = (tip) => tips.push(tip);
	const node = { getBoundingClientRect: () => ({ left: 10, right: 46, top: 800, bottom: 836, width: 36, height: 36 }) };
	const { mod: tipMod } = loadBundle({ refNode: node });
	const tree = tipMod.usageFooterAction({ store, t: tr });
	const button = nodesWhere(tree, (node) => node.type === "button")[0];
	assert.equal(button.props.title, undefined, "no native tooltip, so nothing can double up");
	button.props.onMouseEnter();
	assert.equal(tips.length, 1, "exactly one tooltip");
	assert.deepEqual(tips[0].text.split("\n"), ["外环 · 5 小时 剩余 80%", "内环 · 每周 剩余 12%"]);
	// Arc hover only highlights that arc: it must not rebuild or move the bubble.
	const hits = nodesWhere(tree, (node) => node.type === "circle" && node.props?.stroke === "transparent");
	assert.equal(hits.length, 2);
	hits[1].props.onMouseEnter({ currentTarget: { getBoundingClientRect: () => ({ left: 10, top: 100 }) } });
	assert.equal(tips.length, 1, "arc hover adds no tooltip");
	button.props.onMouseLeave();
	assert.deepEqual(tips[1], null);
});

test("the tooltip names the plan only when the ring mixes plans, and shows a full-amount ratio", () => {
	const tips = [];
	const store = fakeStore({ plans: [OPENCODE, DEEPSEEK], display: { plans: ["opencode-go", "deepseek"], ringCount: 2, ring: [{ planId: "opencode-go", metric: "rolling" }, { planId: "deepseek", metric: "balance", capacity: 200 }] }, status: "ok" });
	store.setTip = (tip) => tips.push(tip);
	const node = { getBoundingClientRect: () => ({ left: 10, right: 46, top: 800, bottom: 836, width: 36, height: 36 }) };
	const { mod: tipMod } = loadBundle({ refNode: node });
	const tree = tipMod.usageFooterAction({ store, t: tr });
	nodesWhere(tree, (node) => node.type === "button")[0].props.onMouseEnter();
	const lines = tips[0].text.split("\n");
	assert.match(lines[0], /^外环 · OpenCode Go · 5 小时 剩余 80%$/);
	assert.match(lines[1], /^内环 · DeepSeek · 余额 .+ \/ .+ \(55%\)$/);
});

test("a configured slot without a reading still gets its own line", () => {
	const store = fakeStore({ plans: [OPENCODE], status: "ok" });
	// Ring slot 2 points at a metric this probe does not carry.
	const summary = mod.usageFormat.summarize([OPENCODE], [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "opencode-go", metric: "missing" }
	]);
	// The joined summary keeps both lines in ring order, empty slot included.
	assert.equal(mod.usageFormat.summaryText(summary, tr), "外环 · 5 小时 剩余 80% · 内环 · 暂无读数");
});
