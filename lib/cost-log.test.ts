import { test } from "node:test";
import assert from "node:assert/strict";
import {
  costMicroUsd,
  newUsageSink,
  addUsage,
  sinkFromUsage,
  sinkMicroUsd,
  buildCostUpdate,
  costDayId,
  usageFromGeminiResponse,
} from "./cost-log";

test("usageFromGeminiResponse reads Gemini usage and counts thinking as output", () => {
  const u = usageFromGeminiResponse({
    usageMetadata: { promptTokenCount: 900, candidatesTokenCount: 120, thoughtsTokenCount: 80, cachedContentTokenCount: 300 },
  });
  assert.deepEqual(u, { inTokens: 900, cachedTokens: 300, outTokens: 200, thoughtTokens: 80 });
});

test("usageFromGeminiResponse returns undefined without a usage block", () => {
  assert.equal(usageFromGeminiResponse({ candidates: [] }), undefined);
  assert.equal(usageFromGeminiResponse(null), undefined);
  assert.equal(usageFromGeminiResponse("x"), undefined);
});

// Prices are dollars per 1M tokens, so tokens x price is exactly micro-dollars.
test("costMicroUsd is unrounded to cents: a small call keeps its real cost", () => {
  // 1,609 in + 1,581 out on flash-lite = 402.25 + 2,371.5 = 2,773.75 micro-dollars.
  // costCents would round this up to 1 cent (10,000 micro-dollars): ~3.6x too high.
  assert.equal(costMicroUsd("gemini-3.1-flash-lite", 1609, 0, 1581), 2774);
});

test("costMicroUsd matches the cent maths at scale", () => {
  // 1M in + 1M out = $0.25 + $1.50 = $1.75 = 175 cents (same case as budget.test.ts).
  assert.equal(costMicroUsd("gemini-3.1-flash-lite", 1_000_000, 0, 1_000_000), 1_750_000);
  assert.equal(costMicroUsd("claude-haiku-5-5", 1_000_000, 0, 0), 100_000);
});

test("costMicroUsd prices cached input at the cached rate and caps cached at input", () => {
  // 600 x 0.25 + 400 x 0.025 + 200 x 1.5 = 150 + 10 + 300
  assert.equal(costMicroUsd("gemini-3.1-flash-lite", 1000, 400, 200), 460);
  // cached larger than input is clamped to input: 1000 x 0.025 = 25
  assert.equal(costMicroUsd("gemini-3.1-flash-lite", 1000, 5000, 0), 25);
});

test("addUsage sums calls per model and sinkMicroUsd prices each model separately", () => {
  const sink = newUsageSink();
  addUsage(sink, "gemini-3.1-flash-lite", { inTokens: 1000, cachedTokens: 0, outTokens: 500, thoughtTokens: 100 });
  addUsage(sink, "gemini-3.1-flash-lite", { inTokens: 1000, cachedTokens: 0, outTokens: 500, thoughtTokens: 0 });
  addUsage(sink, "claude-haiku-5-5", { inTokens: 2000, cachedTokens: 0, outTokens: 1000, thoughtTokens: 0 });
  assert.equal(sink.calls, 3);
  assert.equal(sink.inTokens, 4000);
  assert.equal(sink.outTokens, 2000);
  assert.equal(sink.thoughtTokens, 100);
  // flash-lite: 2 x (1000 x 0.25 + 500 x 1.5) = 2 x 1000 = 2000
  // haiku:      2000 x 0.1 + 1000 x 0.5 = 700
  assert.equal(sinkMicroUsd(sink), 2700);
});

test("sinkFromUsage wraps a single call's usage; missing usage gives an empty sink", () => {
  const one = sinkFromUsage("gemini-3.1-flash-lite", { inTokens: 100, cachedTokens: 0, outTokens: 50, thoughtTokens: 10 });
  assert.equal(one.calls, 1);
  assert.equal(one.thoughtTokens, 10);
  const none = sinkFromUsage("gemini-3.1-flash-lite", undefined);
  assert.equal(none.calls, 0);
  assert.equal(sinkMicroUsd(none), 0);
});

test("buildCostUpdate nests tier and kind and counts failures through requests", () => {
  const sink = newUsageSink();
  addUsage(sink, "gemini-3.1-flash-lite", { inTokens: 1000, cachedTokens: 0, outTokens: 500, thoughtTokens: 0 });
  const ident = (n: number) => n; // stand-in for FieldValue.increment
  const ok = buildCostUpdate({ tier: "free", kind: "rank", sink, ok: true, estimated: false }, ident) as any;
  assert.deepEqual(ok.free.rank, {
    requests: 1,
    okRequests: 1,
    estimatedRequests: 0,
    calls: 1,
    inTokens: 1000,
    cachedTokens: 0,
    outTokens: 500,
    thoughtTokens: 0,
    microUsd: 1000,
  });
  const failed = buildCostUpdate({ tier: "paid", kind: "generation", sink, ok: false, estimated: true }, ident) as any;
  assert.equal(failed.paid.generation.requests, 1);
  assert.equal(failed.paid.generation.okRequests, 0);
  assert.equal(failed.paid.generation.estimatedRequests, 1);
});

test("costDayId is the UTC date", () => {
  assert.equal(costDayId(new Date("2026-12-13T23:59:59Z")), "2026-12-13");
  assert.equal(costDayId(new Date("2026-12-14T00:00:01Z")), "2026-12-14");
});
