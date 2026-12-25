// Per-device server state for signed-out iOS callers (spec §5.3/§7).
// Devices have no Firebase Auth identity, so the Admin SDK owns these
// docs and firestore.rules denies all client access. Semantics mirror
// lib/quota.ts (same limits, same messages, same UTC date anchoring).
import { getAdminDb } from "@/lib/admin-firestore";
import { evaluateGenerationAllowance, GENERATION_LIMITS, today, type PlanKind, type QuotaResult } from "@/lib/quota";

export interface DeviceEntitlement {
  plan: "individual" | "family";
  productField: string; // subscriptions field name, e.g. "family_yearly"
  productId: string;
  transactionId: string;
  originalTransactionId?: string; // budget key (item 28), stable across renewals
  expiresAt: string; // ISO
  renewalDate?: string; // ISO
  verifiedAt: string; // ISO — cache window anchors here (spec §5.4)
}

export interface DeviceDoc {
  freeUsed?: boolean;
  used?: number;
  date?: string;
  recentSets?: string[];
  chatUsed?: number;
  chatDate?: string;
  chatTotal?: number;
  scanUsed?: number;
  scanDate?: string;
  entitlement?: DeviceEntitlement | null;
  linkedUid?: string;
}

const DEVICE_ID_RE = /^[A-Za-z0-9-]{8,64}$/;

export function isValidDeviceId(deviceId: string): boolean {
  return DEVICE_ID_RE.test(deviceId);
}

export async function readDevice(deviceId: string): Promise<DeviceDoc> {
  const db = await getAdminDb();
  const snap = await db.collection("devices").doc(deviceId).get();
  return (snap.data() as DeviceDoc) ?? {};
}

async function patchDevice(
  deviceId: string,
  build: (doc: DeviceDoc) => DeviceDoc
): Promise<boolean> {
  const db = await getAdminDb();
  const ref = db.collection("devices").doc(deviceId);
  try {
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const next = build((snap.data() as DeviceDoc) ?? {});
      tx.set(ref, { ...next, updatedAt: new Date().toISOString() }, { merge: true });
    });
    return true;
  } catch {
    // runTransaction retries contention internally and REJECTS when it
    // gives up — that rejection is the conflict path the meters report
    // as {ok:false, status:500}.
    return false;
  }
}

/** Meter with the limit check INSIDE the transaction: the old
 *  read→check→write shape let concurrent requests from one device both
 *  pass the same count (a fresh device could burn several free notes in
 *  parallel). `build` sees the committed doc and returns the patch plus
 *  the verdict; a rejected build still touches updatedAt so the
 *  transaction has a write. */
async function meterDevice(
  deviceId: string,
  build: (doc: DeviceDoc) => { patch: Partial<DeviceDoc>; result: QuotaResult }
): Promise<QuotaResult> {
  const db = await getAdminDb();
  const ref = db.collection("devices").doc(deviceId);
  try {
    let verdict!: { patch: Partial<DeviceDoc>; result: QuotaResult };
    await db.runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const doc = (snap.data() as DeviceDoc) ?? {};
      verdict = build(doc);
      tx.set(ref, { ...verdict.patch, updatedAt: new Date().toISOString() }, { merge: true });
    });
    return verdict.result;
  } catch {
    return { ok: false, status: 500, message: "Quota update conflict, try again." };
  }
}

/**
 * Read-only generation quota check for signed-out device callers.
 * Does not increment or mutate device quota counters.
 */
export async function canDeviceGenerate(
  deviceId: string,
  plan: PlanKind,
  setId?: string
): Promise<QuotaResult> {
  const doc = await readDevice(deviceId);
  return evaluateGenerationAllowance(doc, plan, false, setId);
}

/** Mirrors meterGeneration() from lib/quota.ts for device callers.
 *  `setId` dedupes retries. Pass only an ID that the server built from the
 *  content; a client-chosen ID would make any request free — a
 *  paid device retrying a failed video generation burns one unit, not one
 *  per attempt. */
export async function meterDeviceGeneration(
  deviceId: string,
  plan: PlanKind,
  setId?: string
): Promise<QuotaResult> {
  const doc = await readDevice(deviceId);

  if (setId && doc.date === today() && (doc.recentSets ?? []).includes(setId)) {
    return { ok: true };
  }

  return meterDevice(deviceId, (d) => {
    const date = today();
    const sameDay = d.date === date;
    if (plan === "free") {
      if (d.freeUsed) {
        return { patch: {}, result: { ok: false, status: 429, message: "Your free note has been used. Upgrade to keep generating." } };
      }
      return {
        patch: { date, used: (sameDay ? d.used ?? 0 : 0) + 1, freeUsed: true, ...(setId && { recentSets: [setId] }) },
        result: { ok: true },
      };
    }
    const limit = plan === "family" ? GENERATION_LIMITS.family : GENERATION_LIMITS.individual;
    const used = sameDay ? d.used ?? 0 : 0;
    if (used >= limit) {
      return { patch: {}, result: { ok: false, status: 429, message: `Daily limit reached (${limit} generations per day). Resets at midnight UTC.` } };
    }
    return {
      patch: { date, used: used + 1, ...(setId && { recentSets: [...(sameDay ? d.recentSets ?? [] : []), setId].slice(-10) }) },
      result: { ok: true },
    };
  });
}

/** Mirrors meterChat() from lib/quota.ts for device callers. Paid keeps
 *  the 100/day ceiling; free devices get 10 lifetime messages (AR
 *  2026-10-29), tracked in chatTotal — never resets, survives reinstalls
 *  with the Keychain UUID. */
export async function meterDeviceChat(
  deviceId: string,
  plan: PlanKind = "free"
): Promise<QuotaResult> {
  return meterDevice(deviceId, (d) => {
    const date = today();
    if (plan === "free") {
      if ((d.chatTotal ?? 0) >= 10) {
        return { patch: {}, result: { ok: false, status: 429, message: "You've used your free chat messages. Upgrade to keep chatting." } };
      }
      return {
        patch: { chatDate: date, chatUsed: (d.chatDate === date ? d.chatUsed ?? 0 : 0) + 1, chatTotal: (d.chatTotal ?? 0) + 1 },
        result: { ok: true },
      };
    }
    const used = d.chatDate === date ? d.chatUsed ?? 0 : 0;
    if (used >= 100) {
      return { patch: {}, result: { ok: false, status: 429, message: "Daily limit reached. Try again tomorrow." } };
    }
    return {
      patch: { chatDate: date, chatUsed: used + 1 },
      result: { ok: true },
    };
  });
}

/** Exam Lens scans (AR 2026-10-29): free devices 3/day, entitled 50/day —
 *  the daily limit is the caller's decision, the counter is always the
 *  device's. v1 keys the counter on devices/{deviceId}; when the dollar
 *  budget lands (items 22-28) entitled scans move to the purchaser's
 *  budgetKey — isolated here so that swap touches one function. */
export async function meterDeviceScan(deviceId: string, limit: number): Promise<QuotaResult> {
  return meterDevice(deviceId, (d) => {
    const date = today();
    const used = d.scanDate === date ? d.scanUsed ?? 0 : 0;
    if (used >= limit) {
      return { patch: {}, result: { ok: false, status: 429, message: "Daily scan limit reached. Resets at midnight UTC." } };
    }
    return {
      patch: { scanDate: date, scanUsed: used + 1 },
      result: { ok: true },
    };
  });
}

/** 503 busy must not consume a scan (item 42: errors are never metered). */
export async function refundDeviceScan(deviceId: string): Promise<void> {
  await patchDevice(deviceId, (d) => ({
    scanUsed: Math.max(0, (d.scanDate === today() ? d.scanUsed ?? 0 : 0) - 1),
  }));
}

// Generation/chat refunds — the same "errors are never metered" principle
// (item 42) for the model calls: the meter runs BEFORE the call as the quota
// gate, so a failed call must give the unit back. A failed generation on a
// free device otherwise permanently burns its one lifetime free note, and a
// failed chat burns one of its 10 lifetime messages.
//
// Pure builders decide the write (unit-tested in devices.test.ts); null means
// nothing to undo — no metered unit (duplicate refund, never-metered caller)
// or the day anchor rolled past midnight, where touching the fresh counters
// would produce a wrong-day decrement.

/** The write that undoes one metered generation, or null for a no-op. */
export function buildGenerationRefund(
  doc: DeviceDoc,
  plan: PlanKind
): Partial<DeviceDoc> | null {
  if (doc.date !== today()) return null;
  if (plan === "free") {
    if (doc.freeUsed !== true) return null;
    return { freeUsed: false, used: Math.max(0, (doc.used ?? 0) - 1) };
  }
  const used = doc.used ?? 0;
  if (!(used > 0)) return null;
  return { used: used - 1 };
}

/** The write that undoes one metered chat message, or null for a no-op. */
export function buildChatRefund(
  doc: DeviceDoc,
  plan: PlanKind
): Partial<DeviceDoc> | null {
  if (doc.chatDate !== today()) return null;
  const chatTotal = doc.chatTotal ?? 0;
  const chatUsed = doc.chatUsed ?? 0;
  if (plan === "free") {
    if (!(chatTotal > 0)) return null;
    return { chatUsed: Math.max(0, chatUsed - 1), chatTotal: chatTotal - 1 };
  }
  if (!(chatUsed > 0)) return null;
  return { chatUsed: chatUsed - 1 };
}

/** Gives back a metered generation when the model call delivered nothing. */
export async function refundDeviceGeneration(deviceId: string, plan: PlanKind): Promise<void> {
  await patchDevice(deviceId, (d) => (buildGenerationRefund(d, plan) ?? {}) as DeviceDoc);
}

/** Gives back a metered chat message when the model call delivered nothing. */
export async function refundDeviceChat(deviceId: string, plan: PlanKind): Promise<void> {
  await patchDevice(deviceId, (d) => (buildChatRefund(d, plan) ?? {}) as DeviceDoc);
}

export async function setDeviceEntitlement(
  deviceId: string,
  entitlement: DeviceEntitlement | null
): Promise<void> {
  const db = await getAdminDb();
  await db.collection("devices").doc(deviceId).set(
    { entitlement, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

/** One-identity-one-budget (spec §5.5): after linking, neither side has a
 *  second free generation. The account-side write is rollover-aware:
 *  date/used are pinned only when the account's counter is NOT already
 *  today's — a stale yesterday `used` must not throttle today, and today's
 *  real usage must not be reset. */
export async function syncFreeUsedAcrossLink(deviceId: string, uid: string): Promise<void> {
  const db = await getAdminDb();
  const [device, quotaSnap] = await Promise.all([
    readDevice(deviceId),
    db.collection("generationQuota").doc(uid).get(),
  ]);
  const quota = (quotaSnap.data() ?? {}) as { freeUsed?: boolean; date?: string };
  if (device.freeUsed && !quota.freeUsed) {
    const isToday = quota.date === today();
    await db.collection("generationQuota").doc(uid).set(
      {
        freeUsed: true,
        ...(!isToday && { date: today(), used: 0 }),
        updatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } else if (quota.freeUsed && !device.freeUsed) {
    await patchDevice(deviceId, () => ({ freeUsed: true }));
  }
}
