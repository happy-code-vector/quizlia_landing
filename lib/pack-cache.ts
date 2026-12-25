// Server-side generation cache (items 9, 45): Firestore-backed so a pack
// or rank result generated on one Netlify instance serves every instance
// and every user — the in-memory Maps in transcript.ts/exam-lens-rank.ts
// only cover one warm lambda. Server-written via the Admin SDK (rules
// default-deny unmatched paths; firestore.rules also blocks the
// collection explicitly), no PII inside: keys are video/page hashes,
// values are model output.
//
// Cached results are served BEFORE metering in the routes and never touch
// a model, so they cost the caller nothing (item 34 Tier 4: "cached study
// packs are served at no cost"; same rule as scan cache hits, item 47).
import { createHash } from "node:crypto";
import { getAdminDb } from "@/lib/admin-firestore";
import { STUDY_PACK_PROMPT_VERSION } from "@/lib/generate-core";
import { extractYouTubeId, normalizeUrlForDedupe } from "@/lib/url-dedupe";
import { withCleanQuizzes } from "@/lib/quiz-sanitize";
import { youtubeVideoId } from "@/lib/transcript";
import { linkFromContent } from "@/lib/web-page";

const COLLECTION = "generationCache";
const TTL_MS = 7 * 24 * 60 * 60 * 1000;

export interface CacheEntry<T> {
  key: string;
  value: T;
}

function docRef(key: string) {
  // Keys arrive pre-scoped ("pack:<videoId>:<variant>:v<n>",
  // "exam-lens:<pageHash>:<profileType>:<language>") — sanitize for a doc id.
  return getAdminDb().then((db) =>
    db.collection(COLLECTION).doc(key.replace(/[^A-Za-z0-9:_-]/g, "_").slice(0, 500))
  );
}

/** Returns the cached value, or null on miss/stale/error — a cache
 *  problem must never fail or slow a generation. Counts a hit and lazily
 *  deletes stale entries. */
export async function readServerCache<T>(key: string): Promise<T | null> {
  try {
    const ref = await docRef(key);
    const snap = await ref.get();
    const doc = snap.data() as { value?: T; createdAt?: string; hits?: number } | undefined;
    if (!doc?.value) return null;
    const age = Date.now() - Date.parse(doc.createdAt || "");
    if (!(age >= 0 && age < TTL_MS)) {
      void ref.delete().catch(() => {});
      return null;
    }
    void ref.update({ hits: (doc.hits ?? 0) + 1, lastHitAt: new Date().toISOString() }).catch(() => {});
    return doc.value;
  } catch (err) {
    console.warn(`[server-cache] read failed for ${key.slice(0, 40)}:`, err);
    return null;
  }
}

/** Fire-and-forget semantics: errors are logged, never thrown. */
export async function writeServerCache<T>(key: string, value: T): Promise<void> {
  try {
    const ref = await docRef(key);
    await ref.set(
      { value, hits: 0, createdAt: new Date().toISOString() },
      { merge: false }
    );
  } catch (err) {
    console.warn(`[server-cache] write failed for ${key.slice(0, 40)}:`, err);
  }
}

// ---- study packs (item 9): key by video id + prompt variant, adult and
// child separate; the prompt version retires entries when prompts change.
// "pack2"/"packurl2": entries under the old prefixes could be written from a
// caller's own text (audit 2026-12-24), so they are never read again.
export function studyPackKey(videoId: string, variant: "adult" | "child" = "adult"): string {
  return `pack2:${videoId}:${variant}:v${STUDY_PACK_PROMPT_VERSION}`;
}

export async function getCachedStudyPack(
  videoId: string,
  variant: "adult" | "child" = "adult"
): Promise<any | null> {
  return withCleanQuizzes(await readServerCache<any>(studyPackKey(videoId, variant)));
}

// ---- link-keyed packs (dedupe spec 2026-11-06): a study pack sourced from
// any link — YouTube id (maps onto the video keys above, so both ingestion
// shapes share one entry) or a normalized web URL (hashed: Firestore doc
// ids cannot contain "/"). null for non-link text — callers skip caching.
export function studyPackLinkKey(link: string): string | null {
  const videoId = extractYouTubeId(link);
  if (videoId) return studyPackKey(videoId);
  const norm = normalizeUrlForDedupe(link);
  if (!norm) return null;
  const hash = createHash("sha256").update(norm).digest("hex").slice(0, 32);
  // "page": packs cached before the server read web pages were written from
  // the address alone, so this key leaves them behind.
  return `packurl2:${hash}:page:v${STUDY_PACK_PROMPT_VERSION}`;
}

export async function getCachedStudyPackForLink(link: string): Promise<any | null> {
  const key = studyPackLinkKey(link);
  return key ? withCleanQuizzes(await readServerCache<any>(key)) : null;
}

// ---- writes. The cache is shared by every user, so this is the only way in:
// a pack is stored only when it came from a source the server read itself.

/** What the server itself read for this request, or null when it read nothing. */
export type FetchedSource = { videoId: string } | { url: string } | null;

/** Request fields that cannot change the prompt or the answer for a lone
 *  link. A field outside this list means "do not cache". */
const INERT_FIELDS = new Set(["type", "content", "mimeType", "fileData", "hint", "sourceKind", "stream", "setId"]);

/** True when normalizeUrlForDedupe keeps every query value and the link has
 *  no login part. Dropped parts reach the model but not the key. */
function keyKeepsWholeLink(link: string): boolean {
  const clean = normalizeUrlForDedupe(link);
  if (!clean) return false;
  const url = new URL(link);
  return !url.username && !url.password && new URL(clean).searchParams.size === url.searchParams.size;
}

/** The key for a pack that was just generated, or null when it must not be
 *  shared. The key comes from what the server read, never from raw content. */
export function freshPackKey(request: any, fetched: FetchedSource): string | null {
  if (!fetched || request?.type !== "study_pack" || request.fileData) return null;
  if (Object.keys(request).some((field) => !INERT_FIELDS.has(field))) return null;
  const link = typeof request.content === "string" ? linkFromContent(request.content) : null;
  if (!link) return null;
  if ("videoId" in fetched) {
    return youtubeVideoId(link) === fetched.videoId ? studyPackKey(fetched.videoId) : null;
  }
  if (!keyKeepsWholeLink(fetched.url) || !keyKeepsWholeLink(link)) return null;
  if (normalizeUrlForDedupe(link) !== normalizeUrlForDedupe(fetched.url)) return null;
  return studyPackLinkKey(fetched.url);
}

/** Stores a fresh pack when it has a note with a title and no error, and
 *  freshPackKey allows it. Never throws. */
export async function cacheFreshStudyPack(request: unknown, fetched: FetchedSource, data: unknown): Promise<void> {
  const pack = data as { error?: unknown; note?: { title?: unknown; error?: unknown } } | null;
  const note = pack?.note;
  if (pack?.error || !note?.title || note.error) return;
  const key = freshPackKey(request, fetched);
  if (key) await writeServerCache(key, data);
}
