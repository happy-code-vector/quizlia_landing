// Cost log: real AI spend per day, split free vs paid and by feature.
//
// Why this exists (2026-12-14): the budget meter (lib/budget.ts) only
// records PAID callers, rounds every call UP to a whole cent, and records
// a worst-case guess for streamed packs and scans. None of that answers
// "what does one successful scan or pack really cost, and what do free
// users cost?". This file measures it. It never enforces anything and
// never throws into the request path.
//
// Storage: costDaily/{YYYY-MM-DD}, one aggregate doc per UTC day, updated
// with atomic increments. No device id, uid or content is stored, so there
// is nothing personal and nothing about children in it.
//   { updatedAt, free|paid: { generation|chat|rank: {
//       requests, okRequests, estimatedRequests,   // failures = requests - okRequests
//       calls,                                     // model calls (a pack is 3, a scan can retry)
//       inTokens, cachedTokens, outTokens,         // outTokens includes thoughtTokens
//       thoughtTokens, microUsd } } }              // microUsd = millionths of a dollar
// Cost per successful scan = microUsd / okRequests / 1e6 (failed calls
// are included in microUsd on purpose: they are real spend).
import { MODEL_PRICES, type MeteredModel } from "@/lib/budget";
import { getAdminDb } from "@/lib/admin-firestore";

export type CostTier = "free" | "paid";
export type CostKind = "generation" | "chat" | "rank";

export interface UsageSink {
  calls: number;
  inTokens: number;
  cachedTokens: number;
  outTokens: number; // includes thoughtTokens
  thoughtTokens: number;
  microUsdByModel: Partial<Record<MeteredModel, number>>;
  tokensByModel: Partial<Record<MeteredModel, { inTokens: number; cachedTokens: number; outTokens: number }>>;
}

export interface CallUsage {
  inTokens: number;
  cachedTokens: number;
  outTokens: number; // includes thoughtTokens
  thoughtTokens?: number;
}

/** Micro-dollars (millionths of a dollar) for one call. Prices are dollars
 *  per 1M tokens, so tokens x price is exactly micro-dollars. Not rounded
 *  to cents. outTokens must already include thinking tokens (they bill as
 *  output). */
export function costMicroUsd(
  model: MeteredModel,
  inTokens: number,
  cachedTokens: number,
  outTokens: number
): number {
  const [pin, pcached, pout] = MODEL_PRICES[model];
  const cached = Math.min(cachedTokens, inTokens);
  return Math.round((inTokens - cached) * pin + cached * pcached + outTokens * pout);
}

export function newUsageSink(): UsageSink {
  return { calls: 0, inTokens: 0, cachedTokens: 0, outTokens: 0, thoughtTokens: 0, microUsdByModel: {}, tokensByModel: {} };
}

/** Adds one model call to a sink. A no-op when no sink is given, so call
 *  sites can pass an optional sink straight through. */
export function addUsage(sink: UsageSink | undefined, model: MeteredModel, u: CallUsage): void {
  if (!sink) return;
  sink.calls += 1;
  sink.inTokens += u.inTokens;
  sink.cachedTokens += u.cachedTokens;
  sink.outTokens += u.outTokens;
  sink.thoughtTokens += u.thoughtTokens ?? 0;
  sink.microUsdByModel[model] =
    (sink.microUsdByModel[model] ?? 0) + costMicroUsd(model, u.inTokens, u.cachedTokens, u.outTokens);
  const t = sink.tokensByModel[model] ?? { inTokens: 0, cachedTokens: 0, outTokens: 0 };
  sink.tokensByModel[model] = {
    inTokens: t.inTokens + u.inTokens,
    cachedTokens: t.cachedTokens + u.cachedTokens,
    outTokens: t.outTokens + u.outTokens,
  };
}

/** Token totals per model, ready for the budget meter (recordSpend takes one
 *  model at a time). Empty when no call was measured. */
export function spendPerModel(
  sink: UsageSink
): { model: MeteredModel; inTokens: number; cachedTokens: number; outTokens: number }[] {
  return (Object.keys(sink.tokensByModel) as MeteredModel[]).map((model) => ({
    model,
    ...sink.tokensByModel[model]!,
  }));
}

/** Token usage from a raw Gemini REST reply (the old pass-through path
 *  returns Gemini's own JSON). Undefined when the reply has no usage block.
 *  outTokens includes thinking tokens, as everywhere else in this file. */
export function usageFromGeminiResponse(json: unknown): CallUsage | undefined {
  const u = (json as { usageMetadata?: Record<string, unknown> } | null)?.usageMetadata;
  if (!u || typeof u !== "object") return undefined;
  const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : 0);
  const thought = n(u.thoughtsTokenCount);
  return {
    inTokens: n(u.promptTokenCount),
    cachedTokens: n(u.cachedContentTokenCount),
    outTokens: n(u.candidatesTokenCount) + thought,
    thoughtTokens: thought,
  };
}

export function sinkFromUsage(model: MeteredModel, u: CallUsage | undefined): UsageSink {
  const sink = newUsageSink();
  if (u) addUsage(sink, model, u);
  return sink;
}

export function sinkMicroUsd(sink: UsageSink): number {
  return Object.values(sink.microUsdByModel).reduce((n, v) => n + (v ?? 0), 0);
}

export function costDayId(at = new Date()): string {
  return at.toISOString().slice(0, 10);
}

export interface CostRecord {
  tier: CostTier;
  kind: CostKind;
  sink: UsageSink;
  /** The request succeeded (the user got a result). */
  ok: boolean;
  /** Tokens were a guess, not provider-measured. */
  estimated: boolean;
}

/** Pure: the nested update for one request. `inc` is FieldValue.increment
 *  in production and an identity function in tests. */
export function buildCostUpdate(rec: CostRecord, inc: (n: number) => unknown): Record<string, unknown> {
  return {
    [rec.tier]: {
      [rec.kind]: {
        requests: inc(1),
        okRequests: inc(rec.ok ? 1 : 0),
        estimatedRequests: inc(rec.estimated ? 1 : 0),
        calls: inc(rec.sink.calls),
        inTokens: inc(rec.sink.inTokens),
        cachedTokens: inc(rec.sink.cachedTokens),
        outTokens: inc(rec.sink.outTokens),
        thoughtTokens: inc(rec.sink.thoughtTokens),
        microUsd: inc(sinkMicroUsd(rec.sink)),
      },
    },
  };
}

/** Records one request into today's aggregate. Never throws. */
export async function recordCostAggregate(rec: CostRecord): Promise<void> {
  try {
    // Same lazy import the Admin loader uses. The bundled build can put
    // FieldValue on `default` instead of the named export (seen 2026-12-14:
    // "Cannot read properties of undefined (reading 'increment')").
    const mod = await import("firebase-admin/firestore");
    const FieldValue = mod.FieldValue ?? (mod as unknown as { default?: typeof mod }).default?.FieldValue;
    if (!FieldValue) throw new Error("FieldValue not found in firebase-admin/firestore");
    const db = await getAdminDb();
    await db
      .collection("costDaily")
      .doc(costDayId())
      .set(
        { updatedAt: new Date().toISOString(), ...buildCostUpdate(rec, (n) => FieldValue.increment(n)) },
        { merge: true }
      );
  } catch (err) {
    console.warn("[cost-log] record failed:", err);
  }
}
