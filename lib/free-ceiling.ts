// One daily total for every caller without a paid budget (audit 2026-12-24,
// finding 3). One server-only document per UTC day, freeSpend/{YYYY-MM-DD},
// changed in a transaction. The worst case is reserved before a paid call and
// corrected to the real cost after it. Amounts are millionths of a dollar, so
// a small call is not rounded up to a whole cent.
//
// One internet address may use at most ADDRESS_SHARE of the total. Its count
// is a document in freeSpendAddresses, named by the day and an HMAC of the
// address with a random salt that the day document holds. The address itself
// is never stored. Each count expires a day after its day ends.
import { createHmac, randomBytes } from "node:crypto";
import { getAdminDb } from "@/lib/admin-firestore";
import { deleteExpired } from "@/lib/expired";
import { sinkFromUsage, sinkMicroUsd, type CallUsage } from "@/lib/cost-log";

const MICRO_PER_CENT = 10_000;
const DEFAULT_CEILING_CENTS = 500;
/** A school shares one address, so this is not lower. */
export const ADDRESS_SHARE = 0.2;

/** Reserve for one transcript or video-length lookup. The provider price is
 *  not recorded anywhere in this project, so this is set high on purpose. */
export const LOOKUP_MICRO_USD = MICRO_PER_CENT;

export const CEILING_MESSAGE = "Daily study limit reached. It resets at midnight UTC.";
export const PAUSED_MESSAGE = "Study generation is briefly paused for maintenance. Please try again soon.";

export type CeilingStore = {
  /** In one transaction: passes today's total and this address's part of it
   *  to next, and writes the new total; the address count moves by the same
   *  amount. null writes nothing and returns false. */
  update(day: string, next: (spent: number, mine: number) => number | null, address: string): Promise<boolean>;
};

const firestoreStore: CeilingStore = {
  async update(day, next, address) {
    const db = await getAdminDb();
    const ref = db.collection("freeSpend").doc(day);
    const expiresAt = new Date(Date.parse(nextMidnight(new Date(`${day}T00:00:00Z`))) + 86_400_000);
    let newAddress = false;
    const written = await db.runTransaction(async (tx) => {
      // Both reads come before both writes, as Firestore requires.
      const doc = (await tx.get(ref)).data();
      const salt: string = doc?.salt || randomBytes(16).toString("hex");
      const hmac = createHmac("sha256", salt).update(address).digest("hex");
      const mineRef = db.collection("freeSpendAddresses").doc(`${day}_${hmac}`);
      const spent = Number(doc?.microUsd) || 0;
      const mineDoc = (await tx.get(mineRef)).data();
      const mine = Number(mineDoc?.microUsd) || 0;
      const value = next(spent, mine);
      if (value === null) return false;
      tx.set(ref, { microUsd: value, salt, updatedAt: new Date().toISOString() });
      tx.set(mineRef, { microUsd: Math.max(0, mine + value - spent), expiresAt });
      newAddress = !mineDoc;
      return true;
    });
    if (written && newAddress) await deleteExpired(db, "freeSpendAddresses");
    return written;
  },
};

/** What a Gemini call cost, or null when that is unknown. Google does not
 *  bill an HTTP 4xx or 5xx reply (ai.google.dev/gemini-api/docs/billing,
 *  read 2026-12-24); the cores mark those replies unbilled. */
export function spentMicroUsd(result: {
  ok: boolean;
  status?: number;
  usage?: CallUsage;
  unbilled?: boolean;
}): number | null {
  if (result.usage) return sinkMicroUsd(sinkFromUsage("gemini-3.1-flash-lite", result.usage));
  if (result.ok) return null;
  return result.unbilled || (result.status ?? 500) < 500 ? 0 : null;
}

/** True for the errors the streamed-pack calls throw on an HTTP error reply,
 *  which is not billed. A timeout or a lost connection is not one. */
export function refusedUpstream(error: unknown): boolean {
  return error instanceof Error && /^(gemini|haiku) \d{3}$/.test(error.message);
}

/** An open reserve. Set spent to the real model cost before settle; null means
 *  "unknown", and keeps the reserve. lookup is the transcript or video-length
 *  lookup inside the reserve: set it when the lookup runs, and settle keeps it. */
export interface Hold {
  spent: number | null;
  lookup: number;
  settle(): Promise<void>;
}

export type CeilingRefusal = {
  ok: false;
  status: 429 | 503;
  code: "budget_reached";
  message: string;
  resetAt: string;
};

function ceilingMicroUsd(): number {
  const raw = process.env.FREE_DAILY_CEILING_CENTS;
  const cents = raw && raw.trim() ? Number(raw) : DEFAULT_CEILING_CENTS;
  return (Number.isFinite(cents) && cents >= 0 ? cents : DEFAULT_CEILING_CENTS) * MICRO_PER_CENT;
}

const nextMidnight = (at: Date) =>
  new Date(Date.UTC(at.getUTCFullYear(), at.getUTCMonth(), at.getUTCDate() + 1)).toISOString();

/** Reserves worst before a paid call. An exempt (paying) caller never reads
 *  or writes the total. address comes from lib/client-address. */
export async function holdFreeSpend(
  exempt: boolean,
  worst: number,
  address: string,
  store: CeilingStore = firestoreStore,
  at = new Date()
): Promise<{ ok: true; hold: Hold } | CeilingRefusal> {
  if (exempt) return { ok: true, hold: { spent: 0, lookup: 0, settle: async () => {} } };
  const day = at.toISOString().slice(0, 10);
  const refuse = (status: 429 | 503, message: string): CeilingRefusal =>
    ({ ok: false, status, code: "budget_reached", message, resetAt: nextMidnight(at) });
  try {
    const limit = ceilingMicroUsd();
    const share = Math.floor(limit * ADDRESS_SHARE);
    const reserved = await store.update(
      day,
      (spent, mine) => (spent + worst > limit || mine + worst > share ? null : spent + worst),
      address
    );
    if (!reserved) return refuse(429, CEILING_MESSAGE);
  } catch (err) {
    console.warn("[free-ceiling] reserve failed:", err);
    return refuse(503, PAUSED_MESSAGE);
  }
  let open = true;
  const hold: Hold = {
    spent: 0,
    lookup: 0,
    async settle() {
      if (!open) return;
      open = false;
      if (hold.spent === null) return;
      const actual = hold.spent + hold.lookup;
      try {
        await store.update(day, (spent) => Math.max(0, spent + actual - worst), address);
      } catch (err) {
        console.warn("[free-ceiling] correction failed, reserve kept:", err);
      }
    },
  };
  return { ok: true, hold };
}
