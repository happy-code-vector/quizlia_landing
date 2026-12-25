// Audit finding 3: every purpose has a size limit and known settings only.
// The "normal" cases are the largest shapes the live clients send.
import { test } from "node:test";
import assert from "node:assert/strict";
import { sizeProblem, safeGenerationConfig, worstCaseMicroUsd, requestShape } from "./request-limits";

const a = (n: number) => "a".repeat(n);
const turn = (text: string) => ({ role: "user", parts: [{ text }] });

test("a normal request of each client shape passes", () => {
  const normal: [string, any][] = [
    ["generation", { type: "study_pack", content: a(250_000), mimeType: "text/plain", hint: "h", sourceKind: "exam_lens" }],
    ["generation", { type: "study_pack", content: "Analyze this PDF", mimeType: "application/pdf", fileData: a(5_500_000) }],
    ["generation", { contents: [{ parts: [{ text: a(20_000) }, { inline_data: { mime_type: "application/pdf", data: a(5_500_000) } }] }], generationConfig: { maxOutputTokens: 65536 } }],
    ["generation", { contents: [{ parts: [{ file_data: { file_uri: "https://youtu.be/dQw4w9WgXcQ" } }, { text: "notes" }] }] }],
    ["chat", { model: "gemini-3.1-flash-lite", contents: [turn(a(200_000)), turn("question")] }],
    ["chat", { question: "why?", source_text: a(200_000), source_kind: "note", history: Array(10).fill({ role: "model", text: a(2_000) }), profile_type: "adult" }],
    ["chat", { question: "why?", context: a(200_000) }],
    ["onboarding", { contents: [turn(a(7_000))] }],
  ];
  for (const [purpose, body] of normal) assert.equal(sizeProblem(purpose, body), null, JSON.stringify(body).slice(0, 80));
});

test("text and files over the limit are refused on both request shapes", () => {
  const big: [string, any][] = [
    ["generation", { type: "study_pack", content: a(250_001) }],
    ["generation", { type: "study_pack", content: "x", fileData: a(8_500_001) }],
    ["generation", { type: "study_pack", content: ["x"] }],
    ["generation", { contents: [turn(a(300_001))] }],
    ["generation", { contents: [{ parts: [{ inlineData: { data: a(8_500_001) } }] }] }],
    ["chat", { contents: [turn(a(250_000))] }],
    ["onboarding", { contents: [turn(a(250_000))] }],
    ["chat", { question: a(20_001), source_text: "s" }],
    ["chat", { question: "q", source_text: a(250_001) }],
    ["chat", { question: "q", context: a(250_001) }],
    ["chat", { question: "q", source_text: "s", history: [{ role: "user", text: a(100_001) }] }],
    ["chat", { question: "q", context: { toString: 1 } }],
  ];
  for (const [purpose, body] of big) assert.equal(typeof sizeProblem(purpose, body), "string", JSON.stringify(body).slice(0, 80));
});

test("generationConfig keeps only known fields, one candidate and a ceiling", () => {
  assert.deepEqual(safeGenerationConfig("generation", { maxOutputTokens: 65536 }), { maxOutputTokens: 65536 });
  assert.deepEqual(
    safeGenerationConfig("generation", { maxOutputTokens: 9e9, candidateCount: 8, thinkingConfig: { thinkingBudget: 9e9 }, temperature: 0.2 }),
    { maxOutputTokens: 65536, temperature: 0.2 }
  );
  assert.deepEqual(safeGenerationConfig("chat", undefined), { maxOutputTokens: 8192 });
  assert.deepEqual(safeGenerationConfig("onboarding", { maxOutputTokens: -5 }), { maxOutputTokens: 8192 });
});

test("the reserve holds RESERVE_OUTPUT_TOKENS of output for each model call", () => {
  const out = (tokens: number) => Math.round(tokens * 1.5);
  assert.ok(worstCaseMicroUsd("generation", { type: "study_pack", content: "x" }, 1) >= out(16384));
  assert.ok(worstCaseMicroUsd("generation", { type: "study_pack", content: "x" }, 1) < out(16385));
  assert.ok(worstCaseMicroUsd("generation", { type: "study_pack", content: "x", stream: true }, 1) >= out(3 * 16384));
  assert.ok(worstCaseMicroUsd("generation", { contents: [turn("x")] }, 0) >= out(16384));
  assert.ok(worstCaseMicroUsd("chat", { contents: [turn("x")] }, 0) >= out(8192));
  assert.ok(worstCaseMicroUsd("chat", { question: "q", context: "c" }, 0) >= out(2048));
  assert.ok(worstCaseMicroUsd("chat", { question: "q", context: "c" }, 0) < out(8192));
});

test("the settings each app build sends pass unchanged", () => {
  // QuizliAI iOS 47b4e21, 7059a51 and 611a517 send maxOutputTokens only.
  for (const maxOutputTokens of [4096, 8192, 16384, 65536]) {
    assert.deepEqual(safeGenerationConfig("generation", { maxOutputTokens }), { maxOutputTokens });
  }
});

test("the reserve follows the branch that the route runs", () => {
  const mixed = { type: "study_pack", content: "x", question: "q", source_text: "s" };
  assert.equal(requestShape("generation", mixed), "generate");
  assert.ok(worstCaseMicroUsd("generation", mixed, 1) >= Math.round(16384 * 1.5));
  assert.equal(requestShape("chat", mixed), "tutor");
  assert.equal(requestShape("generation", { type: "study_pack", content: "x", contents: [] }), "proxy");
  assert.equal(requestShape("chat", { type: "study_pack", content: "x" }), "proxy");
  assert.equal(requestShape("chat", { question: "q", context: "c" }), "chat");
  // Only a study pack streams; another type with stream set is one full call.
  const video = { type: "note", content: "x", mimeType: "video/youtube", stream: true };
  assert.ok(worstCaseMicroUsd("generation", video, 1) >= Math.round(16384 * 1.5));
});

test("a long source_kind, which reaches the tutor prompt, is refused", () => {
  assert.equal(typeof sizeProblem("chat", { question: "q", source_text: "s", source_kind: a(101) }), "string");
});
