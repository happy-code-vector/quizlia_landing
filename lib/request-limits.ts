// Size and settings limits for the iOS proxy, and the worst-case cost of a
// request (audit 2026-12-24, finding 3). Pure functions only.
//
// Each limit is at or above the largest request a live client sends:
//   text 250,000 and file 8,500,000: the same numbers /api/generate uses
//     (the apps cap scans at 5,500,000 base64 characters, Netlify at ~6 MB).
//   chat: the apps send up to 200,000 characters of source text.
//   maxOutputTokens 65,536: the apps ask for this for PDF and video.
import { MODEL_PRICES, RESERVE_OUTPUT_TOKENS } from "@/lib/budget";
import { fileDataEstimateTokens } from "@/lib/file-estimate";

const MAX_TEXT = 250_000;
const MAX_OLD_GENERATION_TEXT = 300_000; // content plus the prompt the app adds
const MAX_FILE = 8_500_000;
const MAX_QUESTION = 20_000;
const MAX_HISTORY = 100_000;

const MAX_OUTPUT = { generation: 65_536, other: 8_192 };
const CONFIG_FIELDS = ["temperature", "topP", "topK", "responseMimeType", "stopSequences"];

/** A file the model reads by address (a video): no bytes to measure. About
 *  one hour of low-resolution video. */
const FILE_URI_TOKENS = 400_000;

const TEXT_TOO_LONG = "This text is too long. Use a shorter part of it.";
const FILE_TOO_LARGE = "This file is too large. Try fewer pages or a smaller file.";

/** The inline data of an old-shape body, and the JSON length of the rest. */
function measureContents(contents: unknown[]) {
  const files: number[] = [];
  const inline: { mimeType: unknown; data: unknown }[] = [];
  let uris = 0;
  const text = JSON.stringify(contents, (key, value) => {
    if ((key === "inlineData" || key === "inline_data") && value) {
      files.push(String(value.data ?? "").length);
      inline.push({ mimeType: value.mimeType ?? value.mime_type, data: value.data });
      return undefined;
    }
    if ((key === "fileData" || key === "file_data") && value) uris += 1;
    return value;
  }).length;
  return { text, files, uris, textBytes: textFileBytes(inline) };
}

/** The decoded size of the inline text/* files. The model reads them as text,
 *  so the text limit applies to them, not the file limit. */
function textFileBytes(files: { mimeType: unknown; data: unknown }[]): number {
  return files
    .filter((f) => /^\s*text\//i.test(String(f.mimeType ?? "")))
    .reduce((sum, f) => sum + Buffer.byteLength(String(f.data ?? ""), "base64"), 0);
}

export function textFileProblem(mimeType: unknown, fileData: unknown): string | null {
  return textFileBytes([{ mimeType, data: fileData }]) > MAX_TEXT ? TEXT_TOO_LONG : null;
}

/** A message for the user when the request is over a limit, else null. The
 *  route answers 413. Run it before any count or paid call. */
export function sizeProblem(purpose: string, body: any): string | null {
  if (!body || typeof body !== "object") return null;
  for (const field of ["type", "mimeType", "content", "fileData", "question", "context", "source_text"]) {
    if (body[field] != null && typeof body[field] !== "string") return "The request is not readable.";
  }
  if ((body.content?.length ?? 0) > MAX_TEXT) return TEXT_TOO_LONG;
  if ((body.context?.length ?? 0) > MAX_TEXT) return TEXT_TOO_LONG;
  if ((body.source_text?.length ?? 0) > MAX_TEXT) return TEXT_TOO_LONG;
  if ((body.question?.length ?? 0) > MAX_QUESTION) return TEXT_TOO_LONG;
  // The apps send "note", "transcript" or "exam_lens"; it goes into a prompt.
  if (typeof body.source_kind === "string" && body.source_kind.length > 100) return TEXT_TOO_LONG;
  if (body.history != null && JSON.stringify(body.history).length > MAX_HISTORY) return TEXT_TOO_LONG;
  if (textFileProblem(body.mimeType, body.fileData)) return TEXT_TOO_LONG;
  if ((body.fileData?.length ?? 0) > MAX_FILE) return FILE_TOO_LARGE;
  if (body.contents != null) {
    if (!Array.isArray(body.contents)) return "The request is not readable.";
    // Chat and onboarding: one limit for text and files together, as before.
    if (purpose !== "generation") return JSON.stringify(body.contents).length > MAX_TEXT ? TEXT_TOO_LONG : null;
    const { text, files, textBytes } = measureContents(body.contents);
    if (textBytes > MAX_TEXT) return TEXT_TOO_LONG;
    if (text > MAX_OLD_GENERATION_TEXT) return TEXT_TOO_LONG;
    if (files.reduce((sum, n) => sum + n, 0) > MAX_FILE) return FILE_TOO_LARGE;
  }
  return null;
}

/** Only known settings reach the model: one candidate, capped output. */
export function safeGenerationConfig(purpose: string, config: any): Record<string, unknown> {
  const ceiling = purpose === "generation" ? MAX_OUTPUT.generation : MAX_OUTPUT.other;
  const asked = Number(config?.maxOutputTokens);
  const safe: Record<string, unknown> = { maxOutputTokens: asked > 0 ? Math.min(asked, ceiling) : ceiling };
  for (const field of CONFIG_FIELDS) {
    if (config?.[field] !== undefined) safe[field] = config[field];
  }
  return safe;
}

export type RequestShape = "generate" | "tutor" | "chat" | "proxy";

/** Which branch of the iOS proxy a body takes. The route and the reserve both
 *  use this, so they cannot disagree. */
export function requestShape(purpose: string, body: any): RequestShape {
  if (purpose === "generation" && body?.type && body?.content && !body?.contents) return "generate";
  if (body?.question && body?.source_text && !body?.contents) return "tutor";
  if (body?.question && body?.context && !body?.contents) return "chat";
  return "proxy";
}

/** Millionths of a dollar. Input counts one token per character, the upper
 *  bound; the real cost replaces this figure after the call. */
export function microUsdFor(inTokens: number, outTokens: number): number {
  const [pin, , pout] = MODEL_PRICES["gemini-3.1-flash-lite"]; // the dearer model in use
  return Math.ceil(inTokens * pin + outTokens * pout);
}

export const fileTokens = (base64Length: number) => (base64Length ? fileDataEstimateTokens(base64Length) : 0);

/** The reserve for one iOS proxy request. Input is counted in full; output as
 *  RESERVE_OUTPUT_TOKENS per model call, not the output cap: the correction
 *  after the call records the real cost when it is higher. sourceChars is the
 *  length of the transcript or web page the server read, when it read one. */
export function worstCaseMicroUsd(purpose: string, body: any, sourceChars: number): number {
  const shape = requestShape(purpose, body);
  if (shape === "tutor") {
    return microUsdFor(String(body.question).length + String(body.source_text).length + MAX_HISTORY, 500);
  }
  if (shape === "chat") {
    return microUsdFor(String(body.question).length + String(body.context).length, 2048);
  }
  if (shape === "proxy") {
    const { text, files, uris } = measureContents(Array.isArray(body?.contents) ? body.contents : []);
    const input = text + files.reduce((sum, n) => sum + fileTokens(n), 0) + uris * FILE_URI_TOKENS;
    const cap = safeGenerationConfig(purpose, body?.generationConfig).maxOutputTokens as number;
    return microUsdFor(input, Math.min(cap, RESERVE_OUTPUT_TOKENS));
  }
  const input = Math.max(sourceChars, body.content.length) + fileTokens(body.fileData?.length ?? 0);
  // A streamed study pack is three model calls.
  const calls = body.stream === true && body.type === "study_pack" && !body.fileData ? 3 : 1;
  return calls * microUsdFor(input, RESERVE_OUTPUT_TOKENS);
}
