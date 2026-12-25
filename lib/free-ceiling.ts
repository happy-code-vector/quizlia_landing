// One daily total for every caller without a paid budget (audit 2026-12-24,
// finding 3). One server-only document per UTC day, freeSpend/{YYYY-MM-DD},
// changed in a transaction. The worst case is reserved before a paid call and
// corrected to the real cost after it. Amounts are millionths of a dollar, so
// a small call is not rounded up to a whole cent.
import { getAdminDb } from "@/lib/admin-firestore";
import { sinkFromUsage, sinkMicroUsd, type CallUsage } from "@/lib/cost-log";

const MICRO_PER_CENT = 10_000;
const DEFAULT_CEILING_CENTS = 500;

/** Reserve for one transcript or video-length lookup. The provider price is
 *  not recorded anywhere in this project, so this is set high on purpose. */
export const LOOKUP_MICRO_USD = MICRO_PER_CENT;

export const CEILING_MESSAGE = "Daily study limit reached. It resets at midnight UTC.";
export const PAUSED_MESSAGE = "Study generation is briefly paused for maintenance. Please try again soon.";

export type CeilingStore = {
  /** In one transaction: passes today's total to next, writes its answer.
   *  null writes nothing and returns false. */
  update(day: string, next: (spent: number) => number | null): Promise<boolean>;
};

const firestoreStore: CeilingStore = {
  async update(day, next) {
    const db = await getAdminDb();
    const ref = db.collection("freeSpend").doc(day);
    return db.runTransaction(async (tx) => {
      const value = next(Number((await tx.get(ref)).data()?.microUsd) || 0);
      if (value === null) return false;
      tx.set(ref, { microUsd: value, updatedAt: new Date().toISOString() });
      return true;
    });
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

/** An open reserve. Set spent to the real cost before settle; null means
 *  "unknown", and keeps the reserve. */
export interface Hold {
  spent: number | null;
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
 *  or writes the total. */
export async function holdFreeSpend(
  exempt: boolean,
  worst: number,
  store: CeilingStore = firestoreStore,
  at = new Date()
): Promise<{ ok: true; hold: Hold } | CeilingRefusal> {
  if (exempt) return { ok: true, hold: { spent: 0, settle: async () => {} } };
  const day = at.toISOString().slice(0, 10);
  const refuse = (status: 429 | 503, message: string): CeilingRefusal =>
    ({ ok: false, status, code: "budget_reached", message, resetAt: nextMidnight(at) });
  try {
    const limit = ceilingMicroUsd();
    const reserved = await store.update(day, (spent) => (spent + worst > limit ? null : spent + worst));
    if (!reserved) return refuse(429, CEILING_MESSAGE);
  } catch (err) {
    console.warn("[free-ceiling] reserve failed:", err);
    return refuse(503, PAUSED_MESSAGE);
  }
  let open = true;
  const hold: Hold = {
    spent: 0,
    async settle() {
      if (!open) return;
      open = false;
      const actual = hold.spent;
      if (actual === null) return;
      try {
        await store.update(day, (spent) => Math.max(0, spent + actual - worst));
      } catch (err) {
        console.warn("[free-ceiling] correction failed, reserve kept:", err);
      }
    },
  };
  return { ok: true, hold };
}
