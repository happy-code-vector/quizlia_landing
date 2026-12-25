// Audit finding 2: a repeated setId and parallel first requests must not give
// a free account more than its one study set. Firestore REST is an in-memory
// fetch that enforces the write preconditions, so nothing leaves the machine.
import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { meterGeneration, meterChat, canGenerate, today } from "./quota";

type Doc = { fields: Record<string, any>; updateTime: string } | null;
let userDoc: Doc;
let quotaDoc: Doc;
let writes = 0;
const realFetch = globalThis.fetch;

beforeEach(() => {
  userDoc = null;
  quotaDoc = null;
  writes = 0;
  globalThis.fetch = (async (input: any, init?: any) => {
    const url = new URL(String(input));
    const reply = (status: number, body: unknown = {}) =>
      ({ ok: status === 200, status, json: async () => body }) as any;
    await new Promise((resolve) => setImmediate(resolve)); // let parallel callers interleave
    if (init?.method === "PATCH") {
      const exists = url.searchParams.get("currentDocument.exists");
      const updateTime = url.searchParams.get("currentDocument.updateTime");
      if (exists === "false" && quotaDoc) return reply(409);
      if (updateTime && updateTime !== quotaDoc?.updateTime) return reply(400);
      const fields = JSON.parse(init.body).fields;
      quotaDoc = { fields: { ...(quotaDoc?.fields ?? {}), ...fields }, updateTime: `t${++writes}` };
      return reply(200, quotaDoc);
    }
    if (url.pathname.includes("/users/")) return userDoc ? reply(200, userDoc) : reply(404);
    return quotaDoc ? reply(200, quotaDoc) : reply(404);
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

const paid = (field: string): Doc => ({
  fields: { subscriptions: { mapValue: { fields: { [field]: { mapValue: { fields: { active: { booleanValue: true } } } } } } } },
  updateTime: "u",
});
const allowed = (results: { ok: boolean }[]) => results.filter((r) => r.ok).length;
const statuses = (results: any[]) => results.filter((r) => !r.ok).map((r) => r.status);

test("free account: a repeated setId is counted each time", async () => {
  assert.equal((await meterGeneration("tok", "u1", "same")).ok, true);
  const second = await meterGeneration("tok", "u1", "same");
  assert.equal(second.ok, false);
  assert.equal((second as any).status, 429);
  assert.equal((await canGenerate("tok", "u1", "same")).ok, false);
});

test("paid account: a repeated setId uses one unit each time", async () => {
  userDoc = paid("individual_yearly");
  for (let i = 0; i < 5; i++) assert.equal((await meterGeneration("tok", "u1", "same")).ok, true);
  assert.equal((await meterGeneration("tok", "u1", "same") as any).status, 429);
});

test("free account: parallel first requests give one study set", async () => {
  const results = await Promise.all(Array.from({ length: 5 }, () => meterGeneration("tok", "u1")));
  assert.equal(allowed(results), 1);
  assert.deepEqual(statuses(results), [429, 429, 429, 429]);
});

test("free account: parallel requests on an existing quota document give one study set", async () => {
  quotaDoc = { fields: { date: { stringValue: today() }, used: { integerValue: "0" } }, updateTime: "t0" };
  const results = await Promise.all(Array.from({ length: 3 }, () => meterGeneration("tok", "u1")));
  assert.equal(allowed(results), 1);
  assert.deepEqual(statuses(results), [429, 429]);
});

test("paid account: parallel requests cannot pass the daily limit", async () => {
  userDoc = paid("weekly");
  quotaDoc = { fields: { date: { stringValue: today() }, used: { integerValue: "4" } }, updateTime: "t0" };
  const results = await Promise.all([meterGeneration("tok", "u1"), meterGeneration("tok", "u1")]);
  assert.equal(allowed(results), 1);
  assert.deepEqual(statuses(results), [429]);
});

test("free account: parallel chat messages cannot pass the lifetime limit", async () => {
  quotaDoc = { fields: { date: { stringValue: today() }, chatTotal: { integerValue: "9" } }, updateTime: "t0" };
  const results = await Promise.all([meterChat("tok", "u1"), meterChat("tok", "u1")]);
  assert.equal(allowed(results), 1);
  assert.deepEqual(statuses(results), [429]);
});
