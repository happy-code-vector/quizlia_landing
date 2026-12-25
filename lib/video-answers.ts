// A finished video note, kept for 24 hours for the caller who paid for it.
// The same caller asking again with the same video, goal and audience (a lost
// answer, a closed app) gets it back with no count, lookup or model call.
// Server-only collection videoAnswers: Firestore default-denies it to clients.
// It is never part of the shared cache. A store error means "no saved answer".
import { createHash } from "node:crypto";
import { getAdminDb } from "@/lib/admin-firestore";

const TTL_MS = 24 * 60 * 60 * 1000;
const MAX_BYTES = 900_000; // under the 1 MiB document limit

export type VideoRequest = { caller: string; videoId: string; goal: string; audience: string };

async function answerRef({ caller, videoId, goal, audience }: VideoRequest) {
  const key = createHash("sha256").update(JSON.stringify([caller, videoId, goal, audience])).digest("hex");
  return (await getAdminDb()).collection("videoAnswers").doc(key);
}

export async function readVideoAnswer(request: VideoRequest): Promise<Record<string, unknown> | null> {
  try {
    const ref = await answerRef(request);
    const doc = (await ref.get()).data();
    if (!doc?.json) return null;
    const expiresAt = doc.expiresAt?.toDate?.() ?? new Date(doc.expiresAt);
    if (!(expiresAt.getTime() > Date.now())) {
      await ref.delete();
      return null;
    }
    return JSON.parse(doc.json);
  } catch (err) {
    console.warn("[video-answers] read failed:", err);
    return null;
  }
}

/** Never throws. expiresAt is a date so that a Firestore TTL policy can use it. */
export async function saveVideoAnswer(request: VideoRequest, answer: Record<string, unknown>): Promise<void> {
  try {
    const json = JSON.stringify(answer);
    if (Buffer.byteLength(json) > MAX_BYTES) return;
    await (await answerRef(request)).set({ json, expiresAt: new Date(Date.now() + TTL_MS) });
  } catch (err) {
    console.warn("[video-answers] save failed:", err);
  }
}
