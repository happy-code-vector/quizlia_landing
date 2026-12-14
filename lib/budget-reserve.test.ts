import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RESERVE_OUTPUT_TOKENS,
  estimateCents,
  costCents,
  dailyAllowanceCents,
  BUDGETS,
} from "./budget";
import { newUsageSink, addUsage, spendPerModel } from "./cost-log";

const M = "gemini-3.1-flash-lite" as const;
const DEC = new Date("2026-12-15T12:00:00Z"); // 31 days: the tightest daily allowance

// The bug (found 2026-12-14): the pre-call check reserved 65,536 output tokens
// = 10 cents, and the daily allowance for Individual is 10 cents. So a paying
// user got ONE pack a day, and a source over ~6,800 tokens was blocked even
// as the first pack of the day. Real cost per pack is ~0.3 cents.
test("the reserve is one call's output cap, not the 65,536 hard ceiling", () => {
  assert.equal(RESERVE_OUTPUT_TOKENS, 16384);
});

test("a first pack is allowed on every plan, even for the longest source (120,000 chars)", () => {
  const longSourceTokens = 120_000 / 4;
  for (const plan of ["individual", "family", "weekly"] as const) {
    const est = estimateCents(M, longSourceTokens, RESERVE_OUTPUT_TOKENS);
    assert.ok(
      est <= dailyAllowanceCents(plan, DEC),
      `${plan}: reserve ${est}c must fit the daily allowance ${dailyAllowanceCents(plan, DEC)}c`
    );
  }
});

// Mirrors checkBudget's two comparisons with the numbers the routes now use:
// reserve before the call, record the real (rounded-up) cost after.
function packsInOneDay(plan: keyof typeof BUDGETS, srcTokens: number, recordedCentsPerPack: number): number {
  let day = 0;
  let period = 0;
  let done = 0;
  const allow = dailyAllowanceCents(plan, DEC);
  const cap = BUDGETS[plan].cents;
  for (let i = 0; i < 100; i++) {
    const est = estimateCents(M, srcTokens, RESERVE_OUTPUT_TOKENS);
    if (period + est > cap || day + est > allow) break;
    day += recordedCentsPerPack;
    period += recordedCentsPerPack;
    done++;
  }
  return done;
}

test("an Individual user can study several packs a day, not one", () => {
  // Real pack = ~1 cent after round-up. Was 1 per day with the old reserve.
  assert.ok(packsInOneDay("individual", 4000, 1) >= 5);
  assert.ok(packsInOneDay("family", 4000, 1) >= 10);
});

test("spendPerModel returns one entry per model with summed tokens, and nothing for an empty sink", () => {
  const sink = newUsageSink();
  addUsage(sink, M, { inTokens: 1000, cachedTokens: 0, outTokens: 400 });
  addUsage(sink, M, { inTokens: 1000, cachedTokens: 100, outTokens: 600 });
  addUsage(sink, "claude-haiku-5-5", { inTokens: 500, cachedTokens: 0, outTokens: 200 });
  const rows = spendPerModel(sink);
  assert.equal(rows.length, 2);
  const flash = rows.find((r) => r.model === M)!;
  assert.deepEqual(flash, { model: M, inTokens: 2000, cachedTokens: 100, outTokens: 1000 });
  assert.deepEqual(spendPerModel(newUsageSink()), []);
});

test("a streamed pack records its real usage (about 1 cent), not the 10 cent worst case", () => {
  // Three calls like streamStudyPack makes: note, flashcards, quizzes.
  const sink = newUsageSink();
  addUsage(sink, M, { inTokens: 3700, cachedTokens: 0, outTokens: 900 });
  addUsage(sink, M, { inTokens: 3700, cachedTokens: 0, outTokens: 700 });
  addUsage(sink, M, { inTokens: 3700, cachedTokens: 0, outTokens: 800 });
  const recorded = spendPerModel(sink).reduce(
    (n, r) => n + costCents(r.model, r.inTokens, r.cachedTokens, r.outTokens),
    0
  );
  assert.equal(recorded, 1);
  assert.ok(recorded < costCents(M, 3700, 0, 65536)); // the old guess
});
