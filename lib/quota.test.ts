import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateGenerationAllowance, GENERATION_LIMITS, today } from "./quota";

const yesterday = "2000-01-01";

test("quota pre-flight: free caller without freeUsed is allowed", () => {
  assert.deepEqual(evaluateGenerationAllowance({}, "free", false), { ok: true });
  assert.deepEqual(evaluateGenerationAllowance({ freeUsed: false, used: 0 }, "free", false), { ok: true });
});

test("quota pre-flight: free caller with freeUsed=true is rejected before paid upstream calls", () => {
  const res = evaluateGenerationAllowance({ freeUsed: true, date: today(), used: 1 }, "free", false);
  assert.equal(res.ok, false);
  if (!res.ok) assert.equal(res.status, 429);
});

test("quota pre-flight: same-day setId retry stays free even at free/daily limit", () => {
  assert.deepEqual(
    evaluateGenerationAllowance({ freeUsed: true, date: today(), used: 1, recentSets: ["set-1"] }, "free", false, "set-1"),
    { ok: true }
  );
  assert.deepEqual(
    evaluateGenerationAllowance(
      { date: today(), used: GENERATION_LIMITS.individual, recentSets: ["set-2"] },
      "individual",
      false,
      "set-2"
    ),
    { ok: true }
  );
});

test("quota pre-flight: paid caller below daily limit is allowed, at limit is rejected", () => {
  assert.deepEqual(
    evaluateGenerationAllowance({ date: today(), used: GENERATION_LIMITS.individual - 1 }, "individual", false),
    { ok: true }
  );
  const blocked = evaluateGenerationAllowance(
    { date: today(), used: GENERATION_LIMITS.individual },
    "individual",
    false
  );
  assert.equal(blocked.ok, false);
  if (!blocked.ok) assert.equal(blocked.status, 429);

  assert.deepEqual(
    evaluateGenerationAllowance({ date: today(), used: GENERATION_LIMITS.family - 1 }, "family", false),
    { ok: true }
  );
});

test("quota pre-flight: yesterday's daily usage resets today for paid plans", () => {
  assert.deepEqual(
    evaluateGenerationAllowance({ date: yesterday, used: GENERATION_LIMITS.individual }, "individual", false),
    { ok: true }
  );
});

test("quota pre-flight: admin callers always bypass limits", () => {
  assert.deepEqual(
    evaluateGenerationAllowance({ freeUsed: true, date: today(), used: 999 }, "free", true),
    { ok: true }
  );
});
