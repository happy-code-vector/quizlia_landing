// Size and settings limits for the iOS proxy, and the worst-case cost of a
// request (audit 2026-12-24, finding 3). Pure functions only.
//
// Each limit is at or above the largest request a live client sends:
//   text 250,000 and file 8,500,000: the same numbers /api/generate uses
//     (the apps cap scans at 5,500,000 base64 characters, Netlify at ~6 MB).
//   chat: the apps send up to 200,000 characters of source text.
//   maxOutputTokens 65,536: the apps ask for this for PDF and video.
import { MODEL_PRICES, RESERVE_OUTPUT_TOKENS, type MeteredModel } from "@/lib/budget";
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

/** Output held for each model call of a free generation. The correction after
 *  the call records the real cost when it is higher. */
export const FREE_OUTPUT_TOKENS = 8_192;

/** The video length assumed before the lookup says more: 30 minutes, set high
 *  for a study video on purpose. It is a choice, not a measurement. Speech is
 *  about 1,000 characters a minute; a model that reads the video itself takes
 *  half of the one-hour figure above. */
const TYPICAL_VIDEO_MINUTES = 30;
export const TYPICAL_TRANSCRIPT_CHARS = TYPICAL_VIDEO_MINUTES * 1_000;
const TYPICAL_VIDEO_TOKENS = FILE_URI_TOKENS / 2;

const TEXT_TOO_LONG = "This text is too long. Use a shorter part of it.";
const FILE_TOO_LARGE = "This file is too large. Try fewer pages or a smaller file.";

/** The inline data of an old-shape body, and the JSON length of the rest. */
function measureContents(contents: unknown[]) {
  const files: number[] = [];
  const inline: { mimeType: unknown; data: unknown }[] = [];
  let uris = 0;
  let videos = 0; // addresses of YouTube videos
  const text = JSON.stringify(contents, (key, value) => {
    if ((key === "inlineData" || key === "inline_data") && value) {
      files.push(String(value.data ?? "").length);
      inline.push({ mimeType: value.mimeType ?? value.mime_type, data: value.data });
      return undefined;
    }
    if ((key === "fileData" || key === "file_data") && value) {
      if (/youtu\.be|youtube\.com/i.test(String(value.fileUri ?? value.file_uri ?? ""))) videos += 1;
      else uris += 1;
    }
    return value;
  }).length;
  return { text, files, inline, uris, videos, textBytes: textFileBytes(inline) };
}

/** The model reads an image or a PDF as pages, and any other file as text. A
 *  file with no type is a PDF, as in lib/generate-core. */
const readAsText = (mimeType: unknown) =>
  !/^\s*($|image\/|application\/pdf)/i.test(String(mimeType ?? ""));

/** The decoded size of the inline files the model reads as text. The text
 *  limit applies to them, not the file limit. */
function textFileBytes(files: { mimeType: unknown; data: unknown }[]): number {
  return files
    .filter((f) => readAsText(f.mimeType))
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

const charTokens = (chars: number) => Math.ceil(chars / 4); // as lib/budget does

/** Input tokens of one inline file. */
function inlineTokens(mimeType: unknown, data: unknown): number {
  const length = String(data ?? "").length;
  return readAsText(mimeType) ? charTokens(textFileBytes([{ mimeType, data }])) : fileTokens(length);
}

/** Millionths of a dollar held for the model calls of one free generation. */
export function freeModelMicroUsd(inputTokens: number, calls = 1, model: MeteredModel = "gemini-3.1-flash-lite"): number {
  const [pin, , pout] = MODEL_PRICES[model];
  return calls * Math.ceil(inputTokens * pin + FREE_OUTPUT_TOKENS * pout);
}

/** The free reserve for a study pack from text, a web page, a file or a
 *  transcript. sourceChars is the length of the page or transcript. */
export function freeGenerationMicroUsd(
  sourceChars: number,
  mimeType: unknown,
  fileData: unknown,
  calls = 1
): number {
  return freeModelMicroUsd(charTokens(sourceChars) + (fileData ? inlineTokens(mimeType, fileData) : 0), calls);
}

/** The model part of the reserve for one iOS proxy request. A generation holds
 *  characters / 4 as input and FREE_OUTPUT_TOKENS per model call; chat and
 *  tutor hold the upper bound. sourceChars is the length of the transcript or
 *  web page, or TYPICAL_TRANSCRIPT_CHARS before the transcript lookup. */
export function worstCaseMicroUsd(purpose: string, body: any, sourceChars: number): number {
  const shape = requestShape(purpose, body);
  if (shape === "tutor") {
    return microUsdFor(String(body.question).length + String(body.source_text).length + MAX_HISTORY, 500);
  }
  if (shape === "chat") {
    return microUsdFor(String(body.question).length + String(body.context).length, 2048);
  }
  if (shape === "proxy") {
    const { text, files, inline, uris, videos } = measureContents(Array.isArray(body?.contents) ? body.contents : []);
    const cap = safeGenerationConfig(purpose, body?.generationConfig).maxOutputTokens as number;
    if (purpose === "generation") {
      const reading = uris * FILE_URI_TOKENS + videos * TYPICAL_VIDEO_TOKENS;
      const input = charTokens(text) + inline.reduce((sum, f) => sum + inlineTokens(f.mimeType, f.data), 0) + reading;
      return microUsdFor(input, Math.min(cap, FREE_OUTPUT_TOKENS));
    }
    const input = text + files.reduce((sum, n) => sum + fileTokens(n), 0) + (uris + videos) * FILE_URI_TOKENS;
    return microUsdFor(input, Math.min(cap, RESERVE_OUTPUT_TOKENS));
  }
  // A streamed study pack is three model calls.
  const calls = body.stream === true && body.type === "study_pack" && !body.fileData ? 3 : 1;
  const isVideo = body.mimeType === "video/youtube";
  return freeGenerationMicroUsd(
    isVideo ? sourceChars : Math.max(sourceChars, body.content.length),
    body.mimeType,
    body.fileData,
    calls
  );
}
