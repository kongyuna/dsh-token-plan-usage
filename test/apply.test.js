import assert from "node:assert/strict";
import { test } from "node:test";

import { apply, name, inject, Config, ownerOnly } from "../lib/index.js";

function fakeContext() {
	const routes = [];
	const cleanups = [];
	const ctx = {
		effect(fn) {
			const cleanup = fn();
			if (typeof cleanup === "function") cleanups.push(cleanup);
			return () => {};
		},
		webServer: {
			register(route) {
				routes.push(route);
				return () => {};
			},
			getOrigin() {
				return "http://127.0.0.1:61830";
			}
		},
		get() {
			return undefined;
		}
	};
	return { ctx, routes, cleanups };
}

test("host plugin exports its name and required service", () => {
	assert.equal(name, "dsh-token-plan-usage");
	assert.deepEqual(inject, ["webServer"]);
	assert.equal(typeof Config, "function");
});

test("apply registers the usage, display-config and cookie routes", () => {
	const { ctx, routes } = fakeContext();
	apply(ctx, {});
	assert.equal(routes.length, 3);
	const byPath = Object.fromEntries(routes.map((route) => [route.path, route]));
	assert.equal(byPath["/dsh-token-plan-usage/usage"].kind, "exact");
	assert.equal(byPath["/dsh-token-plan-usage/config"].kind, "exact");
	assert.equal(byPath["/dsh-token-plan-usage/xiaomi-cookie"].kind, "exact");
	for (const path of ["/dsh-token-plan-usage/usage", "/dsh-token-plan-usage/config", "/dsh-token-plan-usage/xiaomi-cookie"]) {
		assert.equal(typeof byPath[path].handler, "function", path);
		assert.equal(byPath[path].auth, "required", path);
	}
});

test("ownerOnly admits the owner peer and refuses missing or non-owner peers", async () => {
	const calls = [];
	const handler = ownerOnly((_req, _res, peer) => {
		calls.push(peer);
		return "handled";
	});
	const response = () => {
		const res = {
			statusCode: 200,
			headers: {},
			body: null,
			setHeader(name, value) {
				res.headers[name] = value;
			},
			end(value) {
				res.body = JSON.parse(value);
			}
		};
		return res;
	};
	const owner = { principal: { kind: "owner" } };
	assert.equal(await handler({}, response(), owner), "handled");
	assert.deepEqual(calls, [owner]);
	for (const peer of [undefined, { principal: { kind: "viewer" } }]) {
		const res = response();
		assert.equal(await handler({}, res, peer), undefined);
		assert.equal(res.statusCode, 403);
		assert.equal(res.headers["cache-control"], "no-store");
		assert.deepEqual(res.body, { ok: false, code: "forbidden" });
	}
	assert.deepEqual(calls, [owner]);
});

test("apply rejects an invalid config before registering anything", () => {
	const { ctx, routes } = fakeContext();
	assert.throws(() => apply(ctx, { plans: [{ id: "bad", kind: "nope", credentialRef: "X_KEY" }] }), /kind/);
	assert.equal(routes.length, 0);
});
