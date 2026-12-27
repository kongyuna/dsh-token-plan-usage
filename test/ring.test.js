import assert from "node:assert/strict";
import { test } from "node:test";

import { Config, planDescriptors } from "../lib/config.js";
import {
	ALERT_DEFAULT_BELOW,
	ALERT_DEFAULT_CASH_BELOW,
	ALERT_DEFAULT_COLOR,
	BALANCE_DEFAULT_REF,
	DISPLAY_VERSION,
	RING_MAX,
	RING_MIN,
	createConfigHandler,
	fillRing,
	isAmountMetric,
	normalizeAlert,
	normalizeDisplayState,
	previewDisplayState,
	ringCountLimit,
	ringPool
} from "../lib/index.js";

// V4 display model (1–3 ring segments): fixed/custom modes, ordered slots,
// full-ring references, split alert thresholds and migration from v1–v3 files.
// Driven through the pure helpers and the real config handler.

function fakeRes() {
	const res = {
		statusCode: 200,
		headers: {},
		body: null,
		setHeader(name, value) {
			res.headers[name] = value;
		},
		end(value) {
			res.body = value === undefined ? undefined : JSON.parse(value);
		}
	};
	return res;
}

function fakeRequest({ method = "GET", headers = {}, body } = {}) {
	const req = { method, url: "/dsh-token-plan-usage/config", headers };
	if (body !== undefined) {
		req[Symbol.asyncIterator] = async function* () {
			yield Buffer.from(body);
		};
	}
	return req;
}

const JSON_HEADERS = { "content-type": "application/json", origin: "http://127.0.0.1:61830" };
const ORIGIN = () => "http://127.0.0.1:61830";

function plans(entries = ["opencode-go", "deepseek"]) {
	const all = {
		"opencode-go": { id: "opencode-go", kind: "opencode-go", credentialRef: "OPENCODE_GO_API_KEY", baseURL: "https://opencode.example/zen/go" },
		deepseek: { id: "deepseek", kind: "deepseek-balance", credentialRef: "DEEPSEEK_API_KEY", baseURL: "https://api.deepseek.example" },
		xiaomi: { id: "xiaomi-mimo", kind: "xiaomi-console", credentialRef: "XIAOMI_TOKEN_PLAN_COOKIE", baseURL: "https://mimo.example/api/v1" }
	};
	return planDescriptors(Config({ includeDefaults: false, plans: entries.map((id) => all[id]) }));
}

const OPENCODE_ONLY = plans(["opencode-go"]);
const BOTH = plans(["opencode-go", "deepseek"]);
const ALL = plans(["opencode-go", "deepseek", "xiaomi"]);
const ROLLING = { planId: "opencode-go", metric: "rolling" };
const WEEKLY = { planId: "opencode-go", metric: "weekly" };
const MONTHLY = { planId: "opencode-go", metric: "monthly" };
const BALANCE = { planId: "deepseek", metric: "balance" };
const BALANCE_100 = { ...BALANCE, capacity: 100 };
const XIAOMI_MONTHLY = { planId: "xiaomi-mimo", metric: "monthly" };
const XIAOMI_BALANCE = { planId: "xiaomi-mimo", metric: "balance" };

test("v4 constants and metric helpers match the host contract", () => {
	assert.equal(RING_MIN, 1);
	assert.equal(RING_MAX, 3);
	assert.equal(DISPLAY_VERSION, 4);
	assert.equal(ALERT_DEFAULT_BELOW, 10);
	assert.equal(ALERT_DEFAULT_CASH_BELOW, 5);
	assert.equal(ALERT_DEFAULT_COLOR, "");
	assert.equal(BALANCE_DEFAULT_REF, 100);
	assert.equal(isAmountMetric("balance"), true);
	assert.equal(isAmountMetric("rolling"), false);
	assert.equal(isAmountMetric("balance-usd"), false);
});

test("the pool lists every metric of every plan in scope, in config order", () => {
	assert.deepEqual(ringPool(BOTH), [ROLLING, WEEKLY, MONTHLY, BALANCE]);
	assert.equal(ringCountLimit(BOTH), 3);
	assert.equal(ringCountLimit(OPENCODE_ONLY), 3);
	assert.equal(ringCountLimit([]), 0);
});

test("preferred plans come first so a default ring starts from the card", () => {
	assert.deepEqual(ringPool(BOTH, ["deepseek"]).map((slot) => slot.planId)[0], "deepseek");
	assert.deepEqual(fillRing(undefined, 2, BOTH, ["deepseek"]), [BALANCE, ROLLING]);
});

test("fillRing drops invalid and duplicate slots, fills from the pool and caps at three", () => {
	const slots = fillRing([ROLLING, ROLLING, { planId: "opencode-go", metric: "bogus" }, { planId: "nope", metric: "x" }], 3, BOTH);
	assert.deepEqual(slots.map((slot) => `${slot.planId}:${slot.metric}`), ["opencode-go:rolling", "opencode-go:weekly", "opencode-go:monthly"]);
	assert.equal(fillRing(undefined, 4, BOTH).length, 3);
});

test("fillRing keeps a legacy balance capacity only when it is a positive number", () => {
	const [kept] = fillRing([{ ...BALANCE, capacity: 200 }], 1, BOTH);
	assert.equal(kept.capacity, 200);
	const [dropped] = fillRing([{ ...BALANCE, capacity: -5 }], 1, BOTH);
	assert.equal(dropped.capacity, undefined);
});

test("an empty scope returns the empty canonical v4 state", () => {
	assert.deepEqual(normalizeDisplayState({ plans: ["opencode-go"], ringMode: "custom", slots: [ROLLING] }, []), {
		plans: [],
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

test("a fresh save defaults to a fixed ring with the preferred plan's full metric set", () => {
	const state = normalizeDisplayState({}, BOTH);
	assert.deepEqual(state.plans, ["opencode-go", "deepseek"]);
	assert.equal(state.ringMode, "fixed");
	assert.equal(state.ringPlan, "opencode-go");
	assert.deepEqual(state.slots, [ROLLING, WEEKLY, MONTHLY]);
	assert.deepEqual(state.fullRefs, { deepseek: 100 });
	assert.equal(state.alertsEnabled, true);
	assert.equal(state.alertBelow, 10);
	assert.equal(state.alertCashBelow, 5);
	assert.equal(state.alertColor, "");

	const deepseek = normalizeDisplayState({ plans: ["deepseek"] }, BOTH);
	assert.equal(deepseek.ringMode, "fixed");
	assert.equal(deepseek.ringPlan, "deepseek");
	assert.deepEqual(deepseek.slots, [BALANCE_100]);
	assert.deepEqual(deepseek.fullRefs, { deepseek: 100 });

	const xiaomi = normalizeDisplayState({ plans: ["xiaomi-mimo"] }, ALL);
	assert.equal(xiaomi.ringMode, "fixed");
	assert.equal(xiaomi.ringPlan, "xiaomi-mimo");
	assert.deepEqual(xiaomi.slots, [XIAOMI_MONTHLY, { ...XIAOMI_BALANCE, capacity: 100 }]);
	assert.deepEqual(xiaomi.fullRefs, { deepseek: 100, "xiaomi-mimo": 100 });
});

test("a v1 ring migrates into one v4 slot list and derives its mode", () => {
	const mixed = normalizeDisplayState({ plans: ["opencode-go", "deepseek"], ring: [WEEKLY, BALANCE] }, BOTH);
	assert.equal(mixed.ringMode, "custom");
	assert.equal(mixed.ringPlan, "opencode-go");
	assert.deepEqual(mixed.slots, [WEEKLY, BALANCE_100]);
	assert.deepEqual(mixed.fullRefs, { deepseek: 100 });

	const single = normalizeDisplayState({ plans: ["deepseek"], ring: [BALANCE] }, BOTH);
	assert.equal(single.ringMode, "fixed");
	assert.equal(single.ringPlan, "deepseek");
	assert.deepEqual(single.slots, [BALANCE_100]);
});

test("legacy rings presets migrate the active count and truncate a four-segment ring", () => {
	const active = normalizeDisplayState({
		plans: ["opencode-go", "deepseek"],
		ringCount: 3,
		rings: { 2: [WEEKLY, BALANCE], 3: [ROLLING, MONTHLY, BALANCE] }
	}, BOTH);
	assert.equal(active.ringMode, "custom");
	assert.equal(active.ringPlan, "opencode-go");
	assert.deepEqual(active.slots, [ROLLING, MONTHLY, BALANCE_100]);

	const onlyPreset = normalizeDisplayState({
		plans: ["opencode-go"],
		rings: { 1: [MONTHLY] }
	}, BOTH);
	assert.equal(onlyPreset.ringMode, "fixed");
	assert.deepEqual(onlyPreset.slots, [MONTHLY]);

	const legacyFour = normalizeDisplayState({
		plans: ["opencode-go", "deepseek"],
		ringCount: 4,
		rings: { 4: [WEEKLY, MONTHLY, ROLLING, BALANCE] }
	}, BOTH);
	assert.equal(legacyFour.slots.length, 3);
	assert.deepEqual(legacyFour.slots, [WEEKLY, MONTHLY, ROLLING]);
	assert.equal(legacyFour.ringMode, "fixed");
});

test("the oldest iconPlanId preference still contributes its plan's metrics", () => {
	const state = normalizeDisplayState({ iconPlanId: "deepseek" }, BOTH);
	assert.equal(state.slots[0].planId, "deepseek");
	assert.equal(state.slots[0].metric, "balance");
	assert.equal(state.slots[0].capacity, 100);
	assert.equal(state.ringMode, "custom");
});

test("legacy ring counts and slot lists are clamped to three", () => {
	const state = normalizeDisplayState({ plans: ["opencode-go"], ringCount: 4, rings: {} }, OPENCODE_ONLY);
	assert.equal(state.slots.length, 3);
	assert.equal(state.ringMode, "fixed");
	assert.equal(state.ringPlan, "opencode-go");

	const four = normalizeDisplayState({ plans: ["opencode-go", "deepseek"], ring: [ROLLING, WEEKLY, MONTHLY, BALANCE] }, BOTH);
	assert.equal(four.slots.length, 3);
	assert.deepEqual(four.slots, [ROLLING, WEEKLY, MONTHLY]);
});

test("new-format slots are cleaned, deduplicated and never padded", () => {
	const state = normalizeDisplayState({
		plans: ["opencode-go", "deepseek"],
		slots: [ROLLING, ROLLING, { planId: "opencode-go", metric: "bogus" }, { planId: "nope", metric: "x" }]
	}, BOTH);
	assert.equal(state.ringMode, "fixed");
	assert.equal(state.ringPlan, "opencode-go");
	assert.deepEqual(state.slots, [ROLLING]);

	const capped = normalizeDisplayState({
		plans: ["opencode-go", "deepseek"],
		slots: [ROLLING, WEEKLY, MONTHLY, BALANCE]
	}, BOTH);
	assert.equal(capped.slots.length, 3);
	assert.deepEqual(capped.slots, [ROLLING, WEEKLY, MONTHLY]);
});

test("ringMode follows explicit values and otherwise derives from the slots", () => {
	const fixed = normalizeDisplayState({ slots: [WEEKLY, ROLLING] }, BOTH);
	assert.equal(fixed.ringMode, "fixed");
	assert.equal(fixed.ringPlan, "opencode-go");
	assert.deepEqual(fixed.slots, [WEEKLY, ROLLING]);

	const custom = normalizeDisplayState({ plans: ["deepseek", "opencode-go"], slots: [WEEKLY, BALANCE] }, BOTH);
	assert.equal(custom.ringMode, "custom");
	assert.equal(custom.ringPlan, "deepseek");

	const filtered = normalizeDisplayState({ ringMode: "fixed", ringPlan: "opencode-go", slots: [ROLLING, BALANCE] }, BOTH);
	assert.equal(filtered.ringMode, "fixed");
	assert.deepEqual(filtered.slots, [ROLLING]);

	const seeded = normalizeDisplayState({ ringMode: "fixed", ringPlan: "deepseek", slots: [ROLLING] }, BOTH);
	assert.equal(seeded.ringMode, "fixed");
	assert.equal(seeded.ringPlan, "deepseek");
	assert.deepEqual(seeded.slots, [BALANCE_100]);

	const remembered = normalizeDisplayState({ ringMode: "custom", ringPlan: "deepseek", plans: ["opencode-go"], slots: [ROLLING, WEEKLY] }, BOTH);
	assert.equal(remembered.ringMode, "custom");
	assert.equal(remembered.ringPlan, "deepseek");
	assert.deepEqual(remembered.slots, [ROLLING, WEEKLY]);

	const customSeed = normalizeDisplayState({ ringMode: "custom", ringPlan: "opencode-go", plans: ["deepseek"], slots: [] }, BOTH);
	assert.equal(customSeed.ringMode, "custom");
	assert.equal(customSeed.ringPlan, "opencode-go");
	assert.deepEqual(customSeed.slots, [BALANCE_100]);
});

test("fullRefs default to 100 per balance plan, accept overrides and migrate legacy capacities", () => {
	assert.deepEqual(normalizeDisplayState({}, BOTH).fullRefs, { deepseek: 100 });
	const overridden = normalizeDisplayState({ plans: ["deepseek"], fullRefs: { deepseek: 250 } }, BOTH);
	assert.deepEqual(overridden.fullRefs, { deepseek: 250 });
	assert.deepEqual(overridden.slots, [{ planId: "deepseek", metric: "balance", capacity: 250 }]);

	const legacy = normalizeDisplayState({ plans: ["deepseek"], ring: [{ ...BALANCE, capacity: 200 }] }, BOTH);
	assert.deepEqual(legacy.fullRefs, { deepseek: 200 });
	assert.deepEqual(legacy.slots, [{ planId: "deepseek", metric: "balance", capacity: 200 }]);

	const explicitWins = normalizeDisplayState({
		plans: ["deepseek"],
		ring: [{ ...BALANCE, capacity: 200 }],
		fullRefs: { deepseek: 300 }
	}, BOTH);
	assert.deepEqual(explicitWins.fullRefs, { deepseek: 300 });
	assert.equal(explicitWins.slots[0].capacity, 300);

	const sanitized = normalizeDisplayState({
		fullRefs: { deepseek: 1e9, "opencode-go": 200, nope: 50 }
	}, BOTH);
	assert.deepEqual(sanitized.fullRefs, { deepseek: 1e9 });
	assert.equal("opencode-go" in sanitized.fullRefs, false);

	for (const bad of [0, -5, 1e9 + 1, "200", null, Number.NaN]) {
		const state = normalizeDisplayState({ fullRefs: { deepseek: bad } }, BOTH);
		assert.equal(state.fullRefs.deepseek, 100, `bad ref ${String(bad)}`);
	}
});

test("only balance slots carry capacity, and it always comes from fullRefs", () => {
	const state = normalizeDisplayState({
		plans: ["opencode-go", "deepseek"],
		slots: [{ ...ROLLING, capacity: 50 }, { ...BALANCE, capacity: 50 }],
		fullRefs: { deepseek: 240 }
	}, BOTH);
	assert.deepEqual(state.slots, [
		{ planId: "opencode-go", metric: "rolling" },
		{ planId: "deepseek", metric: "balance", capacity: 240 }
	]);
});

test("v4 alerts carry a toggle, split thresholds and a sanitized colour", () => {
	const fresh = normalizeDisplayState({}, BOTH);
	assert.equal(fresh.alertsEnabled, true);
	assert.equal(fresh.alertBelow, 10);
	assert.equal(fresh.alertCashBelow, 5);
	assert.equal(fresh.alertColor, "");

	const legacyOff = normalizeDisplayState({ alertBelow: 0 }, BOTH);
	assert.equal(legacyOff.alertsEnabled, false);
	assert.equal(legacyOff.alertBelow, 0);
	assert.equal(legacyOff.alertCashBelow, 5);

	const legacyOn = normalizeDisplayState({ alertBelow: 25, alertColor: "#ABCDEF" }, BOTH);
	assert.equal(legacyOn.alertsEnabled, true);
	assert.equal(legacyOn.alertBelow, 25);
	assert.equal(legacyOn.alertColor, "#abcdef");

	const explicit = normalizeDisplayState({ alertsEnabled: false, alertBelow: 20, alertCashBelow: 7, alertColor: "#AbC" }, BOTH);
	assert.equal(explicit.alertsEnabled, false);
	assert.equal(explicit.alertBelow, 20);
	assert.equal(explicit.alertCashBelow, 7);
	assert.equal(explicit.alertColor, "#abc");

	const enabledZero = normalizeDisplayState({ alertsEnabled: true, alertBelow: 0 }, BOTH);
	assert.equal(enabledZero.alertsEnabled, true);
	assert.equal(enabledZero.alertBelow, 0);

	for (const bad of [-5, 101, 2.5, "10"]) {
		const state = normalizeDisplayState({ alertBelow: bad }, BOTH);
		assert.equal(state.alertBelow, 10, `bad below ${String(bad)}`);
		assert.equal(state.alertCashBelow, 5);
	}
	for (const bad of [-1, 101, 2.5, "5"]) {
		assert.equal(normalizeDisplayState({ alertCashBelow: bad }, BOTH).alertCashBelow, 5, `bad cash ${String(bad)}`);
	}
	for (const bad of ["red", "#12345", 12]) {
		assert.equal(normalizeDisplayState({ alertColor: bad }, BOTH).alertColor, "", `bad color ${String(bad)}`);
	}
	assert.equal(normalizeAlert({ alertColor: " #0f0 " }).alertColor, "#0f0");
	assert.equal(normalizeAlert({ alertCashBelow: 9 }).alertCashBelow, 9);
});

test("config GET migrates a saved v3 file into the v4 selected state", async () => {
	const handler = createConfigHandler({
		plans: BOTH,
		listProviders: () => ["opencode-go", "deepseek-official"],
		readDisplay: () => ({
			plans: ["opencode-go", "deepseek"],
			ringCount: 3,
			rings: { 3: [ROLLING, WEEKLY, MONTHLY] },
			alertBelow: 15,
			alertColor: "#00ff00"
		}),
		writeDisplay: () => {
			throw new Error("GET must not write");
		}
	});
	const res = fakeRes();
	await handler(fakeRequest(), res);
	assert.equal(res.body.ringLimit, 3);
	assert.deepEqual(res.body.selected, {
		plans: ["opencode-go", "deepseek"],
		ringMode: "fixed",
		ringPlan: "opencode-go",
		slots: [ROLLING, WEEKLY, MONTHLY],
		fullRefs: { deepseek: 100 },
		alertsEnabled: true,
		alertBelow: 15,
		alertCashBelow: 5,
		alertColor: "#00ff00"
	});
});

test("legacy POST converts rings presets into one active v4 slot list", async () => {
	let saved = null;
	const handler = createConfigHandler({
		plans: BOTH,
		listProviders: () => ["opencode-go", "deepseek-official"],
		readDisplay: () => saved ?? {},
		writeDisplay: (state) => {
			saved = state;
		},
		getOrigin: ORIGIN
	});
	const res = fakeRes();
	await handler(fakeRequest({
		method: "POST",
		headers: JSON_HEADERS,
		body: JSON.stringify({
			plans: ["opencode-go", "deepseek"],
			ringCount: 3,
			rings: {
				2: [WEEKLY, BALANCE],
				3: [ROLLING, MONTHLY, { ...BALANCE, capacity: 250 }]
			}
		})
	}), res);
	assert.equal(res.statusCode, 200);
	assert.equal(saved.version, 4);
	assert.deepEqual(saved.plans, ["opencode-go", "deepseek"]);
	assert.equal(saved.ringMode, "custom");
	assert.equal(saved.ringPlan, "opencode-go");
	assert.deepEqual(saved.slots, [ROLLING, MONTHLY, { planId: "deepseek", metric: "balance", capacity: 250 }]);
	assert.deepEqual(saved.fullRefs, { deepseek: 250 });
	assert.equal("rings" in saved, false);
	assert.equal("ringCount" in saved, false);
});

test("POST accepts three slots and refuses more than the mode pool can fill", async () => {
	let saved = null;
	let writes = 0;
	const handler = createConfigHandler({
		plans: BOTH,
		listProviders: () => ["opencode-go", "deepseek-official"],
		readDisplay: () => saved ?? {},
		writeDisplay: (state) => {
			saved = state;
			writes += 1;
		},
		getOrigin: ORIGIN
	});
	const three = fakeRes();
	await handler(fakeRequest({
		method: "POST",
		headers: JSON_HEADERS,
		body: JSON.stringify({
			plans: ["opencode-go", "deepseek"],
			ringMode: "custom",
			ringPlan: "opencode-go",
			slots: [ROLLING, WEEKLY, BALANCE]
		})
	}), three);
	assert.equal(three.statusCode, 200);
	assert.equal(three.body.selected.slots.length, 3);

	const four = fakeRes();
	await handler(fakeRequest({
		method: "POST",
		headers: JSON_HEADERS,
		body: JSON.stringify({
			plans: ["opencode-go", "deepseek"],
			ringMode: "custom",
			ringPlan: "opencode-go",
			slots: [ROLLING, WEEKLY, MONTHLY, BALANCE]
		})
	}), four);
	assert.equal(four.statusCode, 400);
	assert.equal(four.body.code, "ring-count");
	assert.equal(four.body.ringLimit, 3);

	const fixedTooMany = fakeRes();
	await handler(fakeRequest({
		method: "POST",
		headers: JSON_HEADERS,
		body: JSON.stringify({
			plans: ["deepseek"],
			ringMode: "fixed",
			ringPlan: "deepseek",
			slots: [{ planId: "deepseek", metric: "balance" }, ROLLING]
		})
	}), fixedTooMany);
	assert.equal(fixedTooMany.statusCode, 400);
	assert.equal(fixedTooMany.body.code, "ring-count");
	assert.equal(fixedTooMany.body.ringLimit, 1);

	const legacyFour = fakeRes();
	await handler(fakeRequest({
		method: "POST",
		headers: JSON_HEADERS,
		body: JSON.stringify({ plans: ["opencode-go"], ringCount: 4 })
	}), legacyFour);
	assert.equal(legacyFour.statusCode, 400);
	assert.equal(legacyFour.body.code, "ring-count");
	assert.equal(legacyFour.body.ringLimit, 3);
	assert.equal(writes, 1);
});

test("preview caps at three valid distinct slots and fills fullRefs from capacities", () => {
	const raw = [
		"opencode-go::rolling",
		"nope::x",
		"opencode-go::rolling",
		"deepseek::balance::200",
		"opencode-go::weekly",
		"opencode-go::monthly",
		"deepseek::balance"
	];
	const preview = previewDisplayState(BOTH, ["opencode-go", "deepseek"], raw);
	assert.deepEqual(preview.plans, ["opencode-go", "deepseek"]);
	assert.equal(preview.ringMode, "custom");
	assert.equal(preview.ringPlan, "opencode-go");
	assert.deepEqual(preview.slots, [
		ROLLING,
		{ planId: "deepseek", metric: "balance", capacity: 200 },
		WEEKLY
	]);
	assert.deepEqual(preview.fullRefs, { deepseek: 200 });
	assert.equal(preview.alertsEnabled, true);
	assert.equal(preview.alertBelow, 10);
	assert.equal(preview.alertCashBelow, 5);
	assert.equal(preview.alertColor, "");

	const single = previewDisplayState(BOTH, ["deepseek"], ["deepseek::balance"]);
	assert.equal(single.ringMode, "fixed");
	assert.equal(single.ringPlan, "deepseek");
	assert.deepEqual(single.slots, [{ planId: "deepseek", metric: "balance", capacity: 100 }]);
	assert.deepEqual(single.fullRefs, { deepseek: 100 });

	const zeroCapacity = previewDisplayState(BOTH, ["deepseek"], ["deepseek::balance::0"]);
	assert.equal(zeroCapacity.slots[0].capacity, 100);
	assert.equal(previewDisplayState(BOTH, [], []), undefined);
	assert.equal(previewDisplayState(BOTH, [], ["nope::x", "opencode-go::bogus"]), undefined);
});
