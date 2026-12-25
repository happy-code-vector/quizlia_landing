import { NextRequest, NextResponse } from "next/server";
import {
  verifyAppCheck,
  appCheckErrorResponse,
  resolveAccountCaller,
  resolveDeviceCaller,
  devicePlan,
  type DeviceCaller,
} from "@/lib/caller";
import { meterDeviceScan, refundDeviceScan, readDevice, type DeviceDoc } from "@/lib/devices";
import { getAdminDb } from "@/lib/admin-firestore";
import { planFromUserRecord, planFromSubscriptions, today, type PlanKind, type SubscriptionEntry } from "@/lib/quota";
import {
  normalizeSentences,
  isMostlyNoise,
  cacheKey,
  readCache,
  writeCache,
  rankKeyPoints,
  MIN_SENTENCES,
  type RankInput,
} from "@/lib/exam-lens-rank";
import { isValidDeviceId } from "@/lib/devices";

export const dynamic = "force-dynamic";

// Exam Lens rank route (handoff items 42-47; AR go + quota decisions
// 2026-10-29). The iOS contract is ExamLensRanker.swift: error codes are
// strings ("not_enough_text", "scan_limit", "budget_reached", "busy"),
// preVe1 rides on the 429 scan_limit body, and a 2xx carries
// {keyPoints:[{i,q}], language, cached}.
//
// Quota (AR 2026-10-29): free devices 3 scans/day keyed on
// devices/{deviceId}; trial and paid 50/day. v1 counts both on the device
// (the budgetKey migration lands with items 22-28). preVe1 = true until
// the device (or its linked account) has completed any study set — when
// true the app shows "come back tomorrow" instead of the paywall (VE1
// rule: no paywall before the first value event).
const FREE_SCANS_PER_DAY = 3;
const PAID_SCANS_PER_DAY = 50;

function errorResponse(status: number, code: string, message: string, extra?: Record<string, unknown>) {
  return NextResponse.json(
    { error: { code, message }, ...extra },
    { status }
  );
}

/** UTC-midnight reset, matching the device meters' date anchoring. */
function nextResetAt(): string {
  const d = new Date();
  d.setUTCHours(24, 0, 0, 0);
  return d.toISOString();
}

/** preVe1 (AR 2026-10-29): false once the caller has completed ANY study
 *  set. The server's evidence is metered generation activity — the free
 *  note, paid generations, or a study set made from a scan all pass
 *  through the generation meters. */
async function hasCompletedStudySet(deviceDoc: DeviceDoc, uid: string | null): Promise<boolean> {
  if (deviceDoc.freeUsed || (deviceDoc.used ?? 0) > 0) return true;
  if (!uid) return false;
  try {
    const db = await getAdminDb();
    const snap = await db.collection("generationQuota").doc(uid).get();
    const quota = (snap.data() ?? {}) as { freeUsed?: boolean; used?: number };
    return Boolean(quota.freeUsed) || (quota.used ?? 0) > 0;
  } catch {
    // No quota evidence readable: treat as pre-value-event (no paywall).
    return false;
  }
}

/** Account callers' plan + admin flag from users/{uid} (Admin SDK read —
 *  quota.ts reads it through the caller's token; here the server owns the
 *  whole path, so the server reads it). */
async function accountPlan(uid: string): Promise<{ plan: PlanKind; admin: boolean; paid: boolean }> {
  try {
    const db = await getAdminDb();
    const snap = await db.collection("users").doc(uid).get();
    const doc = (snap.data() ?? {}) as {
      subscriptions?: Record<string, SubscriptionEntry>;
      freePlanActive?: boolean;
      freePlanExpiresAt?: unknown;
      admin?: boolean;
    };
    return {
      plan: planFromUserRecord({
        subscriptions: doc.subscriptions ?? {},
        freePlanActive: doc.freePlanActive,
        freePlanExpiresAt: doc.freePlanExpiresAt,
      }),
      admin: Boolean(doc.admin),
      paid: planFromSubscriptions(doc.subscriptions ?? {}) !== "free",
    };
  } catch (err) {
    console.warn("[exam-lens] users read failed, treating as free:", err);
    return { plan: "free", admin: false, paid: false };
  }
}

import { timingLog } from "@/lib/timing";
import { checkBudget, recordSpend, budgetKeyFor, resolveAccountBudget, estimateCents, type BudgetPlan } from "@/lib/budget";
import { newUsageSink, sinkMicroUsd, recordCostAggregate } from "@/lib/cost-log";
import { clientAddress } from "@/lib/client-address";
import { holdFreeSpend } from "@/lib/free-ceiling";
import { microUsdFor } from "@/lib/request-limits";

export async function POST(request: NextRequest) {
  const requestStartedAt = Date.now();
  // Auth exactly as /api/ios/gemini/*: account tokens win, a signed-out
  // device authenticates via X-Device-ID (+ App Check, log-only until
  // APP_CHECK_ENFORCE=1). Every app call site sends X-Device-ID, so the
  // scan counter is always device-keyed.
  try {
    await verifyAppCheck(request);
  } catch (error) {
    const response = appCheckErrorResponse(error);
    if (response) return response;
    throw error;
  }
  const caller = await resolveAccountCaller(request);
  let device: DeviceCaller | null = null;
  if (!caller) {
    device = await resolveDeviceCaller(request);
    if (!device) {
      return errorResponse(401, "unauthenticated", "Not authenticated");
    }
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "bad_request", "Invalid JSON");
  }

  const sentences = normalizeSentences(body?.sentences);
  const language = typeof body?.language === "string" && body.language.trim()
    ? body.language.trim().slice(0, 12)
    : null;
  const profileType: "adult" | "child" = body?.profileType === "child" ? "child" : "adult";
  const pageHash = typeof body?.pageHash === "string" ? body.pageHash.trim().slice(0, 64) : "";
  if (!pageHash) {
    return errorResponse(400, "bad_request", "pageHash required");
  }

  // Validation before any metering (item 42: none of the errors below
  // consume a scan): under 6 usable sentences, or a page that is over 40%
  // digits and symbols (a math worksheet).
  if (sentences.length < MIN_SENTENCES) {
    return errorResponse(422, "not_enough_text", "Not enough readable text on this page. Try scanning a fuller page.");
  }
  if (isMostlyNoise(sentences)) {
    return errorResponse(422, "not_enough_text", "This page looks like numbers and symbols rather than study text.");
  }

  const input: RankInput = { sentences, language, profileType, pageHash };

  // Cache hit: free, unmetered, cached:true (item 45).
  const key = cacheKey(input);
  const hit = await readCache(key);
  if (hit) {
    timingLog("rank", { ok: 1, cache: 1, points: hit.keyPoints.length, totalMs: Date.now() - requestStartedAt });
    return NextResponse.json({ keyPoints: hit.keyPoints, language: hit.language, cached: true });
  }

  // Quota: free devices 3/day, entitled 50/day (admin unlimited, unmetered).
  // Every app call site sends X-Device-ID (QuizliProxyHeaders); a caller
  // without one cannot be scan-metered, and "" is not a valid doc id.
  const deviceId = device?.deviceId || request.headers.get("x-device-id") || "";
  if (!isValidDeviceId(deviceId)) {
    return errorResponse(400, "bad_request", "Device id required");
  }
  let plan: PlanKind;
  let admin = false;
  let paidAccount = false;
  if (caller) {
    const resolved = await accountPlan(caller.uid);
    paidAccount = resolved.paid;
    plan = resolved.plan;
    admin = resolved.admin;
  } else if (device) {
    plan = devicePlan(device.entitlement);
  } else {
    plan = "free";
  }
  const limit = admin ? Infinity : plan === "free" ? FREE_SCANS_PER_DAY : PAID_SCANS_PER_DAY;

  // Callers without a paid budget share one daily total. Two model tries.
  const exempt = admin || Boolean(device?.entitlement) || paidAccount;
  const reserved = await holdFreeSpend(
    exempt,
    2 * microUsdFor(sentences.reduce((n, s) => n + s.t.length, 0), 400),
    clientAddress(request.headers)
  );
  if (!reserved.ok) {
    return errorResponse(reserved.status, reserved.code, reserved.message, { resetAt: reserved.resetAt });
  }
  const hold = reserved.hold;

  const serve = async (): Promise<Response> => {
  if (!admin) {
    const deviceDoc = await readDevice(deviceId);
    const scansToday = deviceDoc.scanDate === today() ? deviceDoc.scanUsed ?? 0 : 0;
    if (scansToday >= limit) {
      const preVe1 = !(await hasCompletedStudySet(deviceDoc, caller?.uid ?? null));
      return errorResponse(429, "scan_limit", "Daily scan limit reached. Resets at midnight UTC.", {
        preVe1,
        resetAt: nextResetAt(),
      });
    }
    const meter = await meterDeviceScan(deviceId, limit);
    if (!meter.ok && meter.status === 500) {
      return errorResponse(503, "busy", "Too many requests right now. Try again in a moment.");
    }
    if (!meter.ok) {
      // Lost a race against the cap: same scan_limit shape as above.
      const preVe1 = !(await hasCompletedStudySet(deviceDoc, caller?.uid ?? null));
      return errorResponse(429, "scan_limit", meter.message, {
        preVe1,
        resetAt: nextResetAt(),
      });
    }
  }

  // Margin stop before the model call (item 42: budget_reached never
  // fails over). Rank calls are sub-cent but no longer free at the paid
  // 50/day cap (up to $1.05/month unrecorded on Individual, 74% of its
  // budget) — each call is recorded after success, same numbers the
  // pre-call check reserved.
  const budget = device?.entitlement
    ? {
        key: budgetKeyFor(device.entitlement),
        plan: (device.entitlement.productField === "weekly"
          ? "weekly"
          : device.entitlement.plan) as BudgetPlan,
      }
    : caller
      ? await resolveAccountBudget(caller.uid)
      : null;
  if (budget?.plan) {
    const est = estimateCents(
      "gemini-3.1-flash-lite",
      Math.ceil(sentences.reduce((n, s) => n + s.t.length, 0) / 4),
      400
    );
    const check = await checkBudget(budget.key, budget.plan, est);
    if (!check.ok) {
      return errorResponse(429, "budget_reached", check.message, { resetAt: check.resetAt });
    }
  }

  // Real usage for the cost log. A scan can make two model calls, and a
  // failed scan still spent tokens, so the sink is recorded either way.
  const costSink = newUsageSink();
  hold.spent = null;
  const outcome = await rankKeyPoints(input, costSink);
  // An HTTP error reply is not billed and adds nothing to the sink.
  if (outcome.ok || outcome.code !== "busy" || !outcome.noReply) hold.spent = sinkMicroUsd(costSink);
  if (!admin && costSink.calls > 0) {
    await recordCostAggregate({
      tier: budget?.plan ? "paid" : "free",
      kind: "rank",
      sink: costSink,
      ok: outcome.ok,
      estimated: false,
    });
  }
  if (!outcome.ok) {
    // Errors are never metered (item 42): give the scan back.
    if (!admin) await refundDeviceScan(deviceId);
    if (outcome.status === 422) {
      return errorResponse(422, "not_enough_text", "Not enough usable sentences on this page. Try another page.");
    }
    return errorResponse(503, "busy", "The scanner is busy right now. Try again in a moment.");
  }

  // Record the spend the pre-call check reserved (same estimate basis:
  // sentence tokens in, 400 out). Cache hits returned above — only a real
  // model call reaches here. Admins have no budget key and stay unmetered.
  if (budget?.plan) {
    await recordSpend(
      budget.key,
      budget.plan,
      "gemini-3.1-flash-lite",
      Math.ceil(sentences.reduce((n, s) => n + s.t.length, 0) / 4),
      0,
      400
    );
  }

  await writeCache(key, outcome.keyPoints, language);
  timingLog("rank", {
    ok: 1,
    cache: 0,
    modelCalls: costSink.calls,
    promptTokens: costSink.inTokens,
    outputTokens: costSink.outTokens,
    thoughtTokens: costSink.thoughtTokens,
    costMicroUsd: sinkMicroUsd(costSink),
    points: outcome.keyPoints.length,
    totalMs: Date.now() - requestStartedAt,
  });
  return NextResponse.json({ keyPoints: outcome.keyPoints, language, cached: false });
  };

  try {
    return await serve();
  } finally {
    await hold.settle();
  }
}
