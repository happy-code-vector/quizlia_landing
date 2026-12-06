// Optional study timer (1.0.13, vet 2026-12-05 "Revision"). Local only: one session per browser,
// stored in localStorage, no Firestore writes. The countdown is always computed from the stored start
// and length, because browsers throttle timers in background tabs.

export const TIMER_LENGTHS = [25, 50, 60] as const;
export const DEFAULT_MINUTES = 25;
export const TIMER_STORAGE_KEY = "quizliai.studyTimer";
/** An end older than this is closed quietly instead of greeting the user with it. */
export const STALE_AFTER_MS = 6 * 60 * 60 * 1000;

export interface TimerSession {
  startedAt: number;
  minutes: number;
  noteId: string;
  noteTitle: string;
}

export function endAt(s: TimerSession): number {
  return s.startedAt + s.minutes * 60_000;
}

export function remainingMs(s: TimerSession, now: number): number {
  return Math.max(0, endAt(s) - now);
}

export function isStale(s: TimerSession, now: number): boolean {
  return now - endAt(s) > STALE_AFTER_MS;
}

/** 24:59, or 1:00:00 for a full hour. Seconds round up so the display never shows 0:00 early. */
export function formatRemaining(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const ss = String(s).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${ss}` : `${m}:${ss}`;
}

export function normalizeMinutes(m: number): number {
  return (TIMER_LENGTHS as readonly number[]).includes(m) ? m : DEFAULT_MINUTES;
}

export function parseSession(raw: string | null): TimerSession | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<TimerSession>;
    if (typeof v.startedAt !== "number" || !Number.isFinite(v.startedAt)) return null;
    if (typeof v.minutes !== "number" || !(TIMER_LENGTHS as readonly number[]).includes(v.minutes)) return null;
    if (typeof v.noteId !== "string" || !v.noteId) return null;
    return { startedAt: v.startedAt, minutes: v.minutes, noteId: v.noteId, noteTitle: typeof v.noteTitle === "string" ? v.noteTitle : "" };
  } catch {
    return null;
  }
}

/** Length change from the running dialog: counts from the original start (25 to 50 means 50 in total). */
export function withMinutes(s: TimerSession, minutes: number): TimerSession {
  return { ...s, minutes: normalizeMinutes(minutes) };
}

export type TimerEvent =
  | { name: "timer_started"; params: { minutes: number } }
  | { name: "timer_finished"; params: { opened_quiz: 0 | 1 } };

/**
 * The web app has no analytics SDK yet. Events go out as a window CustomEvent ("quizliai:analytics")
 * so a sink can subscribe later without touching the timer. Same names and params as iOS.
 */
export function emitTimerEvent(e: TimerEvent): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("quizliai:analytics", { detail: e }));
  if (process.env.NODE_ENV !== "production") console.debug("[analytics]", e.name, e.params);
}
