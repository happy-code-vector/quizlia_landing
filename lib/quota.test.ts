import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildAccountChatRefund,
  buildAccountGenerationRefund,
  evaluateGenerationAllowance,
  GENERATION_LIMITS,
  isPromoActive,
  isSubscriptionEntryActive,
  planFromSubscriptions,
  planFromUserRecord,
  today,
} from "./quota";

const yesterday = "2000-01-01";
const nowMs = Date.parse("2026-12-20T15:00:00Z");
const futureIso = "2027-01-20T15:00:00Z";
const pastIso = "2026-12-19T15:00:00Z";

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
  if (!blocked.ok) {
    assert.equal(blocked.status, 429);
    assert.match(blocked.message, /UTC/);
  }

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

// --- entitlement expiry (#4) & promo recognition (#6) ------------------------

test("subscription expiry: treats active past-renewalDate entries as inactive across timestamp shapes", () => {
  assert.equal(isSubscriptionEntryActive({ active: false, renewalDate: futureIso }, nowMs), false);
  assert.equal(isSubscriptionEntryActive({ active: true }, nowMs), true);
  assert.equal(isSubscriptionEntryActive({ active: true, renewalDate: futureIso }, nowMs), true);
  assert.equal(isSubscriptionEntryActive({ active: true, renewalDate: pastIso }, nowMs), false);
  assert.equal(isSubscriptionEntryActive({ active: true, renewalDate: new Date(pastIso) }, nowMs), false);
  assert.equal(
    isSubscriptionEntryActive({ active: true, renewalDate: { seconds: Math.floor(Date.parse(pastIso) / 1000) } }, nowMs),
    false
  );
  assert.equal(
    isSubscriptionEntryActive({ active: true, renewalDate: { _seconds: Math.floor(Date.parse(futureIso) / 1000) } }, nowMs),
    true
  );
  assert.equal(
    isSubscriptionEntryActive({ active: true, renewalDate: { toDate: () => new Date(pastIso) } }, nowMs),
    false
  );
});

test("planFromSubscriptions ignores lapsed family/individual/weekly entries", () => {
  assert.equal(
    planFromSubscriptions({ family_yearly: { active: true, renewalDate: pastIso } }, nowMs),
    "free"
  );
  assert.equal(
    planFromSubscriptions(
      {
        family_yearly: { active: true, renewalDate: pastIso },
        individual_yearly: { active: true, renewalDate: futureIso },
      },
      nowMs
    ),
    "individual"
  );
  assert.equal(
    planFromSubscriptions({ weekly: { active: true, renewalDate: futureIso } }, nowMs),
    "individual"
  );
});

test("planFromUserRecord honors unexpired promo as individual tier and prefers active paid plan", () => {
  assert.equal(isPromoActive(true, futureIso, nowMs), true);
  assert.equal(isPromoActive(true, pastIso, nowMs), false);
  assert.equal(isPromoActive(false, futureIso, nowMs), false);
  assert.equal(isPromoActive(true, null, nowMs), false);

  assert.equal(
    planFromUserRecord({ subscriptions: {}, freePlanActive: true, freePlanExpiresAt: futureIso }, nowMs),
    "individual"
  );
  assert.equal(
    planFromUserRecord({ subscriptions: {}, freePlanActive: true, freePlanExpiresAt: pastIso }, nowMs),
    "free"
  );
  assert.equal(
    planFromUserRecord(
      {
        subscriptions: { family_yearly: { active: true, renewalDate: futureIso } },
        freePlanActive: true,
        freePlanExpiresAt: futureIso,
      },
      nowMs
    ),
    "family"
  );
  assert.equal(
    planFromUserRecord(
      {
        subscriptions: { family_yearly: { active: true, renewalDate: pastIso } },
        freePlanActive: true,
        freePlanExpiresAt: futureIso,
      },
      nowMs
    ),
    "individual"
  );
});

// --- account refunds (#7) ----------------------------------------------------

test("account generation refund undoes free/paid units only on the same UTC date", () => {
  assert.deepEqual(
    buildAccountGenerationRefund({ date: today(), used: 1, freeUsed: true }, "free"),
    { freeUsed: false, used: 0 }
  );
  assert.equal(
    buildAccountGenerationRefund({ date: today(), used: 1, freeUsed: false }, "free"),
    null
  );
  assert.deepEqual(
    buildAccountGenerationRefund({ date: today(), used: 3 }, "individual"),
    { used: 2 }
  );
  assert.equal(
    buildAccountGenerationRefund({ date: today(), used: 0 }, "family"),
    null
  );
  assert.equal(
    buildAccountGenerationRefund({ date: yesterday, used: 1, freeUsed: true }, "free"),
    null
  );
});

test("account chat refund undoes free/paid messages only on the same UTC date", () => {
  assert.deepEqual(
    buildAccountChatRefund({ date: today(), chatUsed: 1, chatTotal: 4 }, "free"),
    { chatUsed: 0, chatTotal: 3 }
  );
  assert.equal(
    buildAccountChatRefund({ date: today(), chatUsed: 0, chatTotal: 0 }, "free"),
    null
  );
  assert.deepEqual(
    buildAccountChatRefund({ date: today(), chatUsed: 5, chatTotal: 9 }, "individual"),
    { chatUsed: 4 }
  );
  assert.equal(
    buildAccountChatRefund({ date: yesterday, chatUsed: 2, chatTotal: 4 }, "free"),
    null
  );
});
