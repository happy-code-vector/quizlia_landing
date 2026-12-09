import { test } from "node:test";
import assert from "node:assert/strict";
import {
  costCents,
  estimateCents,
  periodIdFor,
  periodResetAt,
  dailyAllowanceCents,
  budgetKeyFor,
} from "./budget";

// The regression that shipped to prod: the scale factor was ×1000000/1e6 = ×1,
// returning micro-dollars where every caller expects cents — 700/350 tokens
// read as 700 cents and tripped the budget on the first call.
test("costCents returns cents, not micro-dollars", () => {
  // 700 in + 350 out on flash-lite = $0.0007 → rounds up to 1 cent.
  assert.equal(costCents("gemini-3.1-flash-lite", 700, 0, 350), 1);
  // 1M in + 1M out = $0.25 + $1.50 = exactly 175 cents.
  assert.equal(costCents("gemini-3.1-flash-lite", 1_000_000, 0, 1_000_000), 175);
  // Cached input priced at the cached rate.
  assert.equal(costCents("gemini-3.1-flash-lite", 1000, 400, 200), 1);
  // 1M input on haiku = $0.10 = 10 cents.
  assert.equal(costCents("claude-haiku-5-5", 1_000_000, 0, 0), 10);
});

test("estimateCents uses the same cent scale", () => {
  assert.equal(estimateCents("gemini-3.1-flash-lite", 700, 350), 1);
  assert.equal(estimateCents("gemini-3.1-flash-lite", 1_000_000, 1_000_000), 175);
});

test("period ids anchor on UTC weeks and months", () => {
  // 2026-12-07 is a Monday.
  assert.equal(periodIdFor("weekly", new Date("2026-12-07T12:00:00Z")), "W2026-12-07");
  // Sunday belongs to the week starting the previous Monday.
  assert.equal(periodIdFor("weekly", new Date("2026-12-06T23:00:00Z")), "W2026-11-30");
  assert.equal(periodIdFor("individual", new Date("2026-12-07T00:00:00Z")), "2026-12");
});

test("period reset dates are the next UTC boundary", () => {
  assert.equal(
    periodResetAt("weekly", new Date("2026-12-07T12:00:00Z")),
    new Date("2026-12-14T00:00:00Z").toISOString()
  );
  assert.equal(
    periodResetAt("individual", new Date("2026-12-07T12:00:00Z")),
    new Date("2027-01-01T00:00:00Z").toISOString()
  );
});

test("daily allowance is 2x period budget over the period's days", () => {
  assert.equal(dailyAllowanceCents("weekly", new Date("2026-12-07T00:00:00Z")), 78); // ceil(2*272/7)
  assert.equal(dailyAllowanceCents("individual", new Date("2026-03-10T00:00:00Z")), 10); // ceil(2*142/31)
});

test("budget keys prefer the original transaction id", () => {
  assert.equal(budgetKeyFor({ transactionId: "t1" }), "otxn:t1");
  assert.equal(budgetKeyFor({ originalTransactionId: "o1", transactionId: "t1" }), "otxn:o1");
});
