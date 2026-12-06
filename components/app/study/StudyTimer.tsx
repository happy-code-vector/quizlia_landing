"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Timer } from "lucide-react";
import { CardDialog } from "@/components/app/CardDialog";
import {
  DEFAULT_MINUTES, TIMER_LENGTHS, TIMER_STORAGE_KEY, emitTimerEvent, formatRemaining, isStale,
  parseSession, remainingMs, withMinutes, type TimerSession,
} from "@/lib/studyTimer";

const ICON = { strokeWidth: 1.75, "aria-hidden": true } as const;

export interface StudyTimerState {
  session: TimerSession | null;
  /** Milliseconds left, computed from the stored start on every tick. */
  remaining: number;
  /** The countdown reached zero and the end dialog has not been closed. */
  finished: boolean;
  start: () => void;
  change: (minutes: number) => void;
  stop: () => void;
  close: (openedQuiz: boolean) => void;
}

// The stored session is an external store: every tab reads localStorage, and writes notify this tab
// directly and other tabs through the storage event.
const listeners = new Set<() => void>();
function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => { if (e.key === TIMER_STORAGE_KEY) cb(); };
  window.addEventListener("storage", onStorage);
  return () => { listeners.delete(cb); window.removeEventListener("storage", onStorage); };
}
function readRaw(): string | null {
  try { return window.localStorage.getItem(TIMER_STORAGE_KEY); } catch { return memoryCopy; }
}
/** Private mode without storage: the timer still runs in this tab. */
let memoryCopy: string | null = null;
function writeStored(s: TimerSession | null) {
  memoryCopy = s ? JSON.stringify(s) : null;
  try {
    if (memoryCopy) window.localStorage.setItem(TIMER_STORAGE_KEY, memoryCopy);
    else window.localStorage.removeItem(TIMER_STORAGE_KEY);
  } catch { /* memoryCopy carries it */ }
  listeners.forEach((l) => l());
}

/**
 * One timer per browser, shared by every tab through localStorage. Started on this note; the end
 * dialog can still send the user to the note the timer was started on.
 */
export function useStudyTimer(noteId: string, noteTitle: string): StudyTimerState {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const session = useMemo(() => parseSession(raw), [raw]);
  const [now, setNow] = useState(() => Date.now());

  // An end hours old is closed quietly.
  useEffect(() => {
    if (session && isStale(session, Date.now())) {
      writeStored(null);
      emitTimerEvent({ name: "timer_finished", params: { opened_quiz: 0 } });
    }
  }, [session]);

  // Background tabs throttle intervals, so each tick reads the clock instead of counting ticks.
  useEffect(() => {
    if (!session) return;
    const tick = () => setNow(Date.now());
    const id = window.setInterval(tick, 1000);
    document.addEventListener("visibilitychange", tick);
    return () => { window.clearInterval(id); document.removeEventListener("visibilitychange", tick); };
  }, [session]);

  const remaining = session ? remainingMs(session, Math.max(now, session.startedAt)) : 0;
  const finished = !!session && remaining === 0;

  // Countdown in the tab title while running; "Time's up" until the end dialog is closed.
  const baseTitle = useRef<string | null>(null);
  const label = session ? (finished ? "Time's up" : formatRemaining(remaining)) : null;
  useEffect(() => {
    if (label) {
      if (baseTitle.current === null) baseTitle.current = document.title;
      document.title = `${label} · ${baseTitle.current}`;
    } else if (baseTitle.current !== null) {
      document.title = baseTitle.current;
      baseTitle.current = null;
    }
  }, [label]);
  useEffect(() => () => { if (baseTitle.current !== null) document.title = baseTitle.current; }, []);

  const start = useCallback(() => {
    const startedAt = Date.now();
    setNow(startedAt);
    writeStored({ startedAt, minutes: DEFAULT_MINUTES, noteId, noteTitle });
    emitTimerEvent({ name: "timer_started", params: { minutes: DEFAULT_MINUTES } });
  }, [noteId, noteTitle]);

  const change = useCallback((minutes: number) => {
    const s = parseSession(readRaw());
    if (!s || remainingMs(s, Date.now()) === 0) return;
    writeStored(withMinutes(s, minutes));
  }, []);

  const stop = useCallback(() => writeStored(null), []);

  const close = useCallback((openedQuiz: boolean) => {
    // Another tab may have closed it already; log only while the session is still stored.
    if (!parseSession(readRaw())) return;
    emitTimerEvent({ name: "timer_finished", params: { opened_quiz: openedQuiz ? 1 : 0 } });
    writeStored(null);
  }, []);

  return { session, remaining, finished, start, change, stop, close };
}

/**
 * Header control for StudySurface. Idle: a 44 px timer button; one click starts 25 minutes.
 * Running: a pill with the countdown that opens the length and Stop dialog.
 */
export function StudyTimerControl({ timer }: { timer: StudyTimerState }) {
  const [open, setOpen] = useState(false);
  const { session, finished } = timer;

  if (!session || finished) {
    return (
      <button
        type="button"
        onClick={timer.start}
        aria-label="Start a 25-minute study timer"
        title="Start a 25-minute study timer"
        className="flex size-11 shrink-0 items-center justify-center rounded-full text-supporting hover:bg-hover-fill hover:text-label"
      >
        <Timer {...ICON} className="size-5" />
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-h-11 shrink-0 items-center px-0.5"
      >
        <span className="flex h-[2.125rem] items-center gap-1.5 rounded-full border border-card-stroke bg-card px-3 text-subheadline font-semibold text-label shadow-card tabular-nums hover:bg-hover-fill">
          <Timer {...ICON} className="size-4" />
          <span className="sr-only">Study timer, time left </span>
          {formatRemaining(timer.remaining)}
        </span>
      </button>
      <CardDialog open={open && !finished} onOpenChange={setOpen} title="Study timer" description={session.noteTitle || undefined}>
        <p className="text-center font-sans text-large-title font-bold tabular-nums" aria-hidden="true">
          {formatRemaining(timer.remaining)}
        </p>
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1 text-subheadline font-semibold">Length</legend>
          <div className="grid grid-cols-3 gap-2">
            {TIMER_LENGTHS.map((m) => {
              const checked = session.minutes === m;
              return (
                <label
                  key={m}
                  className={`flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-2 ${
                    checked ? "border-[1.5px] border-rust bg-rust-wash" : "border border-input bg-card hover:bg-hover-fill"
                  }`}
                >
                  <input
                    type="radio"
                    name="study-timer-length"
                    value={m}
                    checked={checked}
                    onChange={() => timer.change(m)}
                    className="size-4 shrink-0 accent-[var(--primary-fill)]"
                  />
                  <span className="text-callout font-semibold">{m} min</span>
                </label>
              );
            })}
          </div>
        </fieldset>
        <button type="button" onClick={() => { timer.stop(); setOpen(false); }} className="btn-secondary min-h-12 w-full">
          Stop timer
        </button>
      </CardDialog>
    </>
  );
}

const END_LINES = [
  (m: number) => `${m} minutes, done. Now prove it.`,
  () => "Time's up. You stayed. I noticed.",
  () => "Session done. The quiz is waiting.",
];

/**
 * End moment: the bear (a state change), a rotating line, and one primary action that opens the quiz on the
 * note the timer was started on. Closing without the quiz logs opened_quiz 0.
 */
export function StudyTimerEndDialog({
  timer, canQuiz, onQuiz,
}: {
  timer: StudyTimerState;
  canQuiz: boolean;
  onQuiz: () => void;
}) {
  const { session, finished } = timer;
  const line = useMemo(() => {
    if (!session) return "";
    return END_LINES[session.startedAt % END_LINES.length](session.minutes);
  }, [session]);

  if (!session) return null;
  return (
    <CardDialog
      open={finished}
      onOpenChange={(o) => { if (!o) timer.close(false); }}
      title={line}
      description={session.noteTitle || undefined}
    >
      <img src="/mascot/quizliai_mascot_celebrate.webp" alt="" width={160} height={160} className="mx-auto size-28 object-contain" />
      {canQuiz ? (
        <button type="button" onClick={onQuiz} className="btn-primary min-h-12 w-full">Quiz yourself on this note</button>
      ) : (
        <button type="button" onClick={() => timer.close(false)} className="btn-primary min-h-12 w-full">Done</button>
      )}
    </CardDialog>
  );
}
