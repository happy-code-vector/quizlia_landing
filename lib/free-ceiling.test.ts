// Audit finding 3: one daily total for every caller without a paid budget.
// The store is in memory; no Firestore.
import { test } from "node:test";
import assert from "node:assert/strict";
import { holdFreeSpend, spentMicroUsd, refusedUpstream, MAX_CEILING_CENTS, type CeilingStore } from "./free-ceiling";

const CENT = 10_000; // micro-dollars
const LIMIT = 500 * CENT;
const AT = new Date("2026-12-24T15:00:00Z");

function memoryStore(start = 0) {
  const totals = new Map<string, number>([["2026-12-24", start]]);
  const store: CeilingStore = {
    async update(day, next) {
      const value = next(totals.get(day) ?? 0, 0); // read and write with no gap, like a transaction
      if (value === null) return false;
      totals.set(day, value);
      return true;
    },
  };
  return { store, total: () => totals.get("2026-12-24") ?? 0 };
}
const broken: CeilingStore = { update: async () => { throw new Error("store down"); } };

test("a request just under or exactly at the daily total is allowed", async () => {
  for (const start of [LIMIT - 11 * CENT, LIMIT - 10 * CENT]) {
    const { store } = memoryStore(start);
    assert.equal((await holdFreeSpend(false, 10 * CENT, "192.0.2.1", store, AT)).ok, true);
  }
});

test("a request over the daily total answers 429 budget_reached", async () => {
  const { store, total } = memoryStore(LIMIT - 10 * CENT + 1);
  const refused = await holdFreeSpend(false, 10 * CENT, "192.0.2.1", store, AT);
  assert.deepEqual(refused, {
    ok: false,
    status: 429,
    code: "budget_reached",
    message: "Daily study limit reached. It resets at midnight UTC.",
    resetAt: "2026-12-25T00:00:00.000Z",
  });
  assert.equal(total(), LIMIT - 10 * CENT + 1);
});

test("the reserve is corrected to the real cost, and kept when the cost is unknown", async () => {
  const { store, total } = memoryStore();
  const known: any = await holdFreeSpend(false, 10 * CENT, "192.0.2.1", store, AT);
  assert.equal(total(), 10 * CENT);
  known.hold.spent = 3000;
  await known.hold.settle();
  await known.hold.settle(); // a second call changes nothing
  assert.equal(total(), 3000);
  const unknown: any = await holdFreeSpend(false, 10 * CENT, "192.0.2.1", store, AT);
  unknown.hold.spent = null;
  await unknown.hold.settle();
  assert.equal(total(), 3000 + 10 * CENT);
});

test("parallel requests cannot pass the total together", async () => {
  const { store } = memoryStore(LIMIT - 25 * CENT);
  const results = await Promise.all(Array.from({ length: 5 }, () => holdFreeSpend(false, 10 * CENT, "192.0.2.1", store, AT)));
  assert.equal(results.filter((r) => r.ok).length, 2);
});

test("store failure stops a free caller with 503 and lets a paying caller continue", async () => {
  const free = await holdFreeSpend(false, CENT, "192.0.2.1", broken, AT);
  assert.equal(free.ok, false);
  assert.equal((free as any).status, 503);
  assert.equal((free as any).code, "budget_reached");
  assert.match((free as any).message, /briefly paused/);
  assert.equal((await holdFreeSpend(true, CENT, "192.0.2.1", broken, AT)).ok, true);
});

test("a failed correction keeps the reserve and does not throw", async () => {
  let calls = 0;
  const flaky: CeilingStore = { update: async () => { if (calls++) throw new Error("down"); return true; } };
  const r: any = await holdFreeSpend(false, CENT, "192.0.2.1", flaky, AT);
  r.hold.spent = 0;
  await r.hold.settle();
});

test("FREE_DAILY_CEILING_CENTS changes the total", async () => {
  process.env.FREE_DAILY_CEILING_CENTS = "1";
  try {
    // The store here counts no address part, so five fifths fill the total.
    const { store } = memoryStore();
    for (let i = 0; i < 5; i++) assert.equal((await holdFreeSpend(false, CENT / 5, "192.0.2.1", store, AT)).ok, true);
    assert.equal((await holdFreeSpend(false, 1, "192.0.2.1", store, AT)).ok, false);
  } finally {
    delete process.env.FREE_DAILY_CEILING_CENTS;
  }
});

test("a model call that Gemini refuses costs nothing; no answer keeps the reserve", () => {
  const usage = { inTokens: 1000, cachedTokens: 0, outTokens: 100 };
  assert.equal(spentMicroUsd({ ok: true, usage }), 400);
  assert.equal(spentMicroUsd({ ok: false, status: 500, usage }), 400);
  assert.equal(spentMicroUsd({ ok: false, status: 500, unbilled: true }), 0); // HTTP 4xx or 5xx upstream
  assert.equal(spentMicroUsd({ ok: false, status: 422 }), 0); // refused before the model
  assert.equal(spentMicroUsd({ ok: false, status: 500 }), null);
  assert.equal(spentMicroUsd({ ok: true }), null);
});

test("a streamed pack that ends on an HTTP error reply is not billed for that call", () => {
  assert.equal(refusedUpstream(new Error("gemini 400")), true);
  assert.equal(refusedUpstream(new Error("haiku 503")), true);
  assert.equal(refusedUpstream(new Error("The operation was aborted due to timeout")), false);
  assert.equal(refusedUpstream(new TypeError("fetch failed")), false);
});

test("FREE_DAILY_CEILING_CENTS clamps to MAX_CEILING_CENTS", async () => {
  process.env.FREE_DAILY_CEILING_CENTS = "999999";
  try {
    const { store } = memoryStore(MAX_CEILING_CENTS * CENT);
    const blocked = await holdFreeSpend(false, 1, "192.0.2.1", store, AT);
    assert.equal(blocked.ok, false);
    assert.equal((blocked as any).status, 429);
    const { store: under } = memoryStore(MAX_CEILING_CENTS * CENT - 1);
    assert.equal((await holdFreeSpend(false, 1, "192.0.2.1", under, AT)).ok, true);
  } finally {
    delete process.env.FREE_DAILY_CEILING_CENTS;
  }
});

test("AI_GENERATION_ENABLED=false stops both free and exempt callers with 503", async () => {
  process.env.AI_GENERATION_ENABLED = "false";
  try {
    const { store } = memoryStore();
    for (const exempt of [false, true]) {
      const r = await holdFreeSpend(exempt, CENT, "192.0.2.1", store, AT);
      assert.equal(r.ok, false);
      assert.equal((r as any).status, 503);
      assert.equal((r as any).code, "budget_reached");
    }
  } finally {
    delete process.env.AI_GENERATION_ENABLED;
  }
});
