// Tests for R13 (nested periods map in lib/budget.ts), shadow mode, and kill switch.
// Import test-fakes first so firebase-admin/firestore is faked before budget loads.
import { docs, logs, reset } from "./test-fakes";
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  checkBudget,
  recordSpend,
  periodIdFor,
  todayUTC,
  dailyAllowanceCents,
  BUDGETS,
} from "./budget";

beforeEach(reset);

test("R13: recordSpend writes nested periods[periodId] map, accumulates, and blocks checkBudget", async () => {
  const key = "otxn:r13-test-1";
  const periodId = periodIdFor("individual");
  const day = todayUTC();

  // 1M input + 1M output on gemini-3.1-flash-lite = 175 cents (above $1.42 monthly cap).
  await recordSpend(key, "individual", "gemini-3.1-flash-lite", 10_000, 0, 10_000);
  const afterFirst = docs.get(`usage/${key}`);
  assert.ok(afterFirst, "usage doc should be written");
  assert.equal(afterFirst[`periods.${periodId}`], undefined, "must NOT write literal dotted key");
  assert.ok(afterFirst.periods?.[periodId], "must nest under periods[periodId]");
  const firstSpent = afterFirst.periods[periodId].spentCents;
  assert.ok(firstSpent > 0, "spentCents must be positive");
  assert.equal(afterFirst.periods[periodId].days[day], firstSpent);

  // Preserve sibling period IDs when recording.
  docs.set(`usage/${key}`, {
    ...afterFirst,
    periods: {
      ...afterFirst.periods,
      "2026-01": { spentCents: 42, byModel: {}, days: { "2026-01-01": 42 } },
    },
  });

  // Second call accumulates onto the same periodId and day.
  await recordSpend(key, "individual", "gemini-3.1-flash-lite", 10_000, 0, 10_000);
  const afterSecond = docs.get(`usage/${key}`);
  assert.equal(afterSecond.periods[periodId].spentCents, firstSpent * 2);
  assert.equal(afterSecond.periods[periodId].days[day], firstSpent * 2);
  assert.equal(afterSecond.periods["2026-01"].spentCents, 42, "sibling period must be preserved");

  // Push spent just over the daily allowance and verify checkBudget blocks.
  const allow = dailyAllowanceCents("individual");
  await recordSpend(key, "individual", "gemini-3.1-flash-lite", 1_000_000, 0, 0); // +25 cents
  const updated = docs.get(`usage/${key}`);
  assert.ok(updated.periods[periodId].spentCents >= 25);

  // Daily check blocks when daySpent + est > allow (and period check blocks when > cap).
  const blockedDaily = await checkBudget(key, "individual", Math.max(1, allow));
  assert.equal(blockedDaily.ok, false);
  assert.ok(blockedDaily.kind === "daily" || blockedDaily.kind === "period");

  // Force period cap breach and verify kind === "period".
  docs.set(`usage/${key}`, {
    periods: {
      [periodId]: {
        spentCents: BUDGETS.individual.cents,
        byModel: {},
        days: { [day]: 0 },
      },
    },
  });
  const blockedPeriod = await checkBudget(key, "individual", 1);
  assert.equal(blockedPeriod.ok, false);
  assert.equal(blockedPeriod.kind, "period");
});

test("PAID_BUDGET_SHADOW=1 logs warning and allows instead of blocking", async () => {
  const key = "otxn:r13-shadow";
  const periodId = periodIdFor("individual");
  docs.set(`usage/${key}`, {
    periods: {
      [periodId]: {
        spentCents: BUDGETS.individual.cents + 10,
        byModel: {},
        days: { [todayUTC()]: 50 },
      },
    },
  });
  process.env.PAID_BUDGET_SHADOW = "1";
  const result = await checkBudget(key, "individual", 1);
  assert.equal(result.ok, true);
  assert.equal(result.softStepDown, true);
  assert.ok(logs.some((l) => l.includes("[budget] shadow would block period")));
});

test("AI_GENERATION_ENABLED=false immediately returns kill_switch in checkBudget", async () => {
  process.env.AI_GENERATION_ENABLED = "false";
  const result = await checkBudget("otxn:kill-test", "individual", 1);
  assert.equal(result.ok, false);
  assert.equal(result.kind, "kill_switch");
});
