import assert from "node:assert/strict";
import { test } from "node:test";

import { Config, planDescriptors } from "../lib/config.js";
import {
	createConfigHandler,
	fillRing,
	normalizeDisplayState,
	previewDisplayState,
	ringCountLimit,
	ringPool
} from "../lib/index.js";

// Ring segments (1–4): migration, per-count presets, the limit that follows the
// candidate pool, and the preview cap. Driven through the real handlers.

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
		deepseek: { id: "deepseek", kind: "deepseek-balance", credentialRef: "DEEPSEEK_API_KEY", baseURL: "https://api.deepseek.example" }
	};
	return planDescriptors(Config({ includeDefaults: false, plans: entries.map((id) => all[id]) }));
}

const OPENCODE_ONLY = plans(["opencode-go"]);
const BOTH = plans(["opencode-go", "deepseek"]);
const ROLLING = { planId: "opencode-go", metric: "rolling" };
const WEEKLY = { planId: "opencode-go", metric: "weekly" };
const MONTHLY = { planId: "opencode-go", metric: "monthly" };
const BALANCE = { planId: "deepseek", metric: "balance" };

test("the pool lists every metric of every plan in scope, in config order", () => {
	assert.deepEqual(ringPool(BOTH), [ROLLING, WEEKLY, MONTHLY, BALANCE]);
	assert.equal(ringCountLimit(BOTH), 4);
	assert.equal(ringCountLimit(OPENCODE_ONLY), 3);
	assert.equal(ringCountLimit([]), 0);
});

test("preferred plans come first so a default ring starts from the card", () => {
	assert.deepEqual(ringPool(BOTH, ["deepseek"]).map((slot) => slot.planId)[0], "deepseek");
	assert.deepEqual(fillRing(undefined, 2, BOTH, ["deepseek"]), [BALANCE, ROLLING]);
});

test("fillRing drops invalid and duplicate slots, then fills from the pool", () => {
	const slots = fillRing([ROLLING, ROLLING, { planId: "opencode-go", metric: "bogus" }, { planId: "nope", metric: "x" }], 3, BOTH);
	assert.deepEqual(slots.map((slot) => `${slot.planId}:${slot.metric}`), ["opencode-go:rolling", "opencode-go:weekly", "opencode-go:monthly"]);
});

test("fillRing keeps a balance capacity only when it is a positive number", () => {
	const [kept] = fillRing([{ ...BALANCE, capacity: 200 }], 1, BOTH);
	assert.equal(kept.capacity, 200);
	const [dropped] = fillRing([{ ...BALANCE, capacity: -5 }], 1, BOTH);
	assert.equal(dropped.capacity, undefined);
});

test("a v1 two-segment ring migrates to ringCount 2 and its own preset", () => {
	const state = normalizeDisplayState({ plans: ["opencode-go", "deepseek"], ring: [WEEKLY, BALANCE] }, BOTH);
	assert.equal(state.ringCount, 2);
	assert.deepEqual(state.ring, [WEEKLY, BALANCE]);
	assert.deepEqual(state.rings["2"], [WEEKLY, BALANCE]);
});

test("a v1 single-entry ring migrates to a one-segment ring", () => {
	const state = normalizeDisplayState({ plans: ["deepseek"], ring: [BALANCE] }, BOTH);
	assert.equal(state.ringCount, 1);
	assert.deepEqual(state.ring, [BALANCE]);
});

test("the ring count is clamped to what the pool can fill", () => {
	const state = normalizeDisplayState({ plans: ["opencode-go"], ringCount: 4, rings: {} }, OPENCODE_ONLY);
	assert.equal(state.ringCount, 3);
	assert.equal(state.ring.length, 3);
});

test("config GET reports the limit and every per-count preset", async () => {
	const handler = createConfigHandler({
		plans: BOTH,
		listProviders: () => ["opencode-go", "deepseek-official"],
		readDisplay: () => ({ plans: ["opencode-go", "deepseek"], ringCount: 3, rings: { 3: [ROLLING, WEEKLY, MONTHLY] } }),
		writeDisplay: () => {
			throw new Error("GET must not write");
		}
	});
	const res = fakeRes();
	await handler(fakeRequest(), res);
	assert.equal(res.body.ringLimit, 4);
	assert.equal(res.body.selected.ringCount, 3);
	assert.equal(res.body.selected.rings["3"].length, 3);
	assert.equal(res.body.selected.rings["4"].length, 4);
});

test("POST keeps the other counts' presets when one count is saved", async () => {
	let saved = null;
	const handler = createConfigHandler({
		plans: BOTH,
		listProviders: () => ["opencode-go", "deepseek-official"],
		readDisplay: () => ({ plans: ["opencode-go", "deepseek"], ringCount: 2, rings: { 2: [WEEKLY, BALANCE] } }),
		writeDisplay: (state) => {
			saved = state;
		},
		getOrigin: ORIGIN
	});
	const res = fakeRes();
	await handler(fakeRequest({
		method: "POST",
		headers: JSON_HEADERS,
		body: JSON.stringify({ plans: ["opencode-go", "deepseek"], ringCount: 3, rings: { 3: [ROLLING, MONTHLY, BALANCE] } })
	}), res);
	assert.equal(res.statusCode, 200);
	assert.equal(saved.ringCount, 3);
	assert.deepEqual(saved.rings["2"], [WEEKLY, BALANCE], "the two-segment preset is untouched");
	assert.deepEqual(saved.rings["3"], [ROLLING, MONTHLY, BALANCE]);
});

test("POST accepts four segments when four metrics are in scope", async () => {
	let saved = null;
	const handler = createConfigHandler({
		plans: BOTH,
		listProviders: () => ["opencode-go", "deepseek-official"],
		readDisplay: () => ({}),
		writeDisplay: (state) => {
			saved = state;
		},
		getOrigin: ORIGIN
	});
	const res = fakeRes();
	await handler(fakeRequest({
		method: "POST",
		headers: JSON_HEADERS,
		body: JSON.stringify({ plans: ["opencode-go", "deepseek"], ringCount: 4 })
	}), res);
	assert.equal(res.statusCode, 200);
	assert.equal(saved.ringCount, 4);
	assert.equal(saved.rings["4"].length, 4);
});

test("POST refuses a count the pool cannot fill, with code ring-count", async () => {
	let wrote = false;
	const handler = createConfigHandler({
		plans: plans(["opencode-go"]),
		listProviders: () => ["opencode-go"],
		readDisplay: () => ({}),
		writeDisplay: () => {
			wrote = true;
		},
		getOrigin: ORIGIN
	});
	// 4 exceeds the three-metric pool; 0, 2.5 and "3" are not valid counts at all.
	for (const ringCount of [4, 0, 2.5, "3"]) {
		const res = fakeRes();
		await handler(fakeRequest({
			method: "POST",
			headers: JSON_HEADERS,
			body: JSON.stringify({ plans: ["opencode-go"], ringCount })
		}), res);
		assert.equal(res.statusCode, 400, `ringCount ${JSON.stringify(ringCount)}`);
		assert.equal(res.body.code, "ring-count");
		assert.equal(res.body.ringLimit, 3);
	}
	assert.equal(wrote, false);
});

test("preview accepts up to four ring entries and ignores the rest", () => {
	const raw = ["opencode-go::rolling", "opencode-go::weekly", "opencode-go::monthly", "deepseek::balance::200", "opencode-go::monthly"];
	const preview = previewDisplayState(BOTH, ["opencode-go", "deepseek"], raw);
	assert.equal(preview.ringCount, 4);
	assert.equal(preview.ring.length, 4);
	assert.equal(preview.ring[3].capacity, 200);
});
