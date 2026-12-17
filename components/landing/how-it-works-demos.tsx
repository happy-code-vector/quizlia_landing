"use client";

import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";

/**
 * Deterministic live HTML/CSS step windows for "How it works" (per Meng To's html-demo pattern):
 * - Driven by a single tick clock paused off-screen (IntersectionObserver) and when the tab is hidden.
 * - Starts and settles at END_TICK under prefers-reduced-motion: reduce (and on SSR / initial paint)
 *   so there are no layout jumps and static/reduced views show the complete end frame.
 * - Adapts natively to Light and Dark Mode using design tokens from globals.css.
 */

export type StepId = "1" | "2" | "3";

const TOTAL_TICKS = 64;
const END_TICK = 56;
const TICK_MS = 100;

const STAGE_SURFACE =
  "relative flex min-h-[13.25rem] w-full min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-divider bg-card p-3.5 shadow-card sm:p-4";

function useDemoClock(): { ref: React.RefObject<HTMLDivElement | null>; tick: number } {
  const ref = useRef<HTMLDivElement | null>(null);
  const [tick, setTick] = useState(END_TICK);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    let visible = false;
    let timer: ReturnType<typeof setInterval> | null = null;

    const stop = () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    };

    const start = () => {
      if (timer || !visible || document.hidden || mq.matches) return;
      timer = setInterval(() => {
        setTick((t) => (t + 1) % TOTAL_TICKS);
      }, TICK_MS);
    };

    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    const onMotionChange = () => {
      if (mq.matches) {
        stop();
        setTick(END_TICK);
      } else {
        start();
      }
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) start();
        else stop();
      },
      { threshold: 0.3 },
    );

    io.observe(el);
    document.addEventListener("visibilitychange", onVisibility);
    mq.addEventListener("change", onMotionChange);

    return () => {
      stop();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      mq.removeEventListener("change", onMotionChange);
    };
  }, []);

  return { ref, tick };
}

function DemoCursor({
  x,
  y,
  pressed,
  visible,
}: {
  x: string;
  y: string;
  pressed: boolean;
  visible: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      style={{ left: x, top: y }}
      className={`pointer-events-none absolute z-10 transition-[left,top,transform,opacity] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:hidden ${
        visible ? "opacity-100" : "opacity-0"
      } ${pressed ? "scale-90" : "scale-100"}`}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 18 18"
        fill="none"
        className="drop-shadow-xs"
      >
        <path
          d="M3 2L14 9L8.6 10.4L6.4 15.5L3 2Z"
          fill="var(--card)"
          stroke="var(--label)"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function AddLessonStage({ tick }: { tick: number }) {
  const prefix = "youtube.com/watch?v=";
  const suffix = "mitosis-intro";
  const typedLen =
    tick >= 16 ? suffix.length : tick <= 2 ? 0 : Math.min(suffix.length, Math.round(((tick - 2) / 14) * suffix.length));
  const clicking = tick >= 20 && tick <= 23;
  const ready = tick >= 25;
  const cursorVisible = tick >= 10 && tick <= 34;
  const cursorAtButton = tick >= 16 && tick <= 30;

  return (
    <div aria-hidden="true" className="pointer-events-none relative flex flex-1 select-none flex-col justify-between gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-full border border-rust bg-rust-wash/50 px-2.5 py-0.5 text-footnote font-semibold text-rust-on-tint">
          YouTube
        </span>
        <span className="rounded-full border border-divider bg-control/60 px-2.5 py-0.5 text-footnote font-medium text-supporting">
          PDF
        </span>
        <span className="rounded-full border border-divider bg-control/60 px-2.5 py-0.5 text-footnote font-medium text-supporting">
          Photo
        </span>
      </div>

      <div className="flex h-10 min-w-0 items-center gap-2 rounded-lg border border-divider bg-control/60 px-2.5">
        <span className="tabular shrink-0 rounded bg-card px-1.5 py-0.5 text-footnote font-semibold text-rust">
          VIDEO
        </span>
        <span className="min-w-0 truncate text-footnote font-medium text-label">
          {prefix}
          {suffix.slice(0, typedLen)}
          {typedLen < suffix.length && (
            <span className="ml-0.5 inline-block h-3.5 w-0.5 align-middle bg-rust motion-reduce:hidden" />
          )}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 pt-0.5">
        <span
          className={`inline-flex h-8 items-center rounded-full px-3.5 text-footnote font-semibold transition-transform duration-[140ms] ease-[cubic-bezier(0.23,1,0.32,1)] ${
            ready ? "bg-rust-wash text-rust-on-tint" : "bg-primary text-primary-foreground"
          } ${clicking ? "scale-95" : "scale-100"}`}
        >
          {ready ? "Study set built" : "Make study set"}
        </span>
        <span
          className={`inline-flex items-center gap-1 text-footnote font-semibold transition-opacity duration-200 ${
            ready ? "text-label opacity-100" : "text-supporting opacity-70"
          }`}
        >
          {ready && <Check strokeWidth={2.25} className="size-4 text-success" />}
          <span>{ready ? "12 cards & quiz" : "48 min lecture"}</span>
        </span>
      </div>

      <DemoCursor
        x={cursorAtButton ? "26%" : "82%"}
        y={cursorAtButton ? "78%" : "84%"}
        pressed={clicking}
        visible={cursorVisible}
      />
    </div>
  );
}

function ReadNotesStage({ tick }: { tick: number }) {
  const row1 = tick >= 3;
  const row2 = tick >= 11;
  const row3 = tick >= 19;
  const highlight = tick >= 27;

  return (
    <div aria-hidden="true" className="pointer-events-none flex flex-1 select-none flex-col justify-start gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-subheadline font-semibold text-label">Mitosis, explained</span>
        <span className="tabular shrink-0 rounded-full bg-rust-wash px-2.5 py-0.5 text-footnote font-semibold text-rust-on-tint">
          5 min read
        </span>
      </div>

      <dl className="divide-y divide-divider border-t border-divider">
        <div className={`grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2 py-2.5 transition-opacity duration-200 ${row1 ? "opacity-100" : "opacity-35"}`}>
          <dt className="text-footnote font-semibold text-rust">Goal</dt>
          <dd className="text-footnote leading-snug text-label">
            Split one cell into{" "}
            <span className={`rounded px-1 transition-colors duration-200 ${highlight ? "bg-rust-wash font-semibold text-label" : ""}`}>
              2 identical cells
            </span>
          </dd>
        </div>
        <div className={`grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2 py-2.5 transition-opacity duration-200 ${row2 ? "opacity-100" : "opacity-35"}`}>
          <dt className="text-footnote font-semibold text-rust">Phases</dt>
          <dd className="truncate text-footnote leading-snug text-label">Prophase → Metaphase → Telophase</dd>
        </div>
        <div className={`grid grid-cols-[4.5rem_minmax(0,1fr)] gap-2 pt-2.5 transition-opacity duration-200 ${row3 ? "opacity-100" : "opacity-35"}`}>
          <dt className="text-footnote font-semibold text-rust">Check</dt>
          <dd className="text-footnote leading-snug text-label">46 chromosomes preserved in each</dd>
        </div>
      </dl>
    </div>
  );
}

function TakeQuizStage({ tick }: { tick: number }) {
  const hovering = tick >= 14 && tick < 26;
  const clicking = tick >= 22 && tick <= 25;
  const answered = tick >= 26;
  const cursorVisible = tick >= 10 && tick <= 34;
  const cursorAtChoice = tick >= 14 && tick <= 30;

  return (
    <div aria-hidden="true" className="pointer-events-none relative flex flex-1 select-none flex-col justify-between gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-footnote font-semibold text-supporting">Quick check</span>
        <span className="tabular rounded-full bg-control px-2.5 py-0.5 text-footnote font-semibold text-label">
          {answered ? "3 / 3 mastered" : "2 / 3 mastered"}
        </span>
      </div>

      <p className="text-subheadline font-semibold leading-snug text-label">
        How many identical cells does mitosis make?
      </p>

      <div className="flex flex-col gap-2">
        <div
          className={`flex min-h-10 items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-footnote font-semibold transition-[border-color,transform,background-color] duration-[160ms] ease-[cubic-bezier(0.23,1,0.32,1)] ${
            answered
              ? "border-2 border-success bg-card text-label"
              : hovering
                ? "border border-input bg-hover-fill text-label"
                : "border border-divider bg-card text-label"
          } ${clicking ? "scale-[0.98]" : "scale-100"}`}
        >
          <span>Two identical diploid cells</span>
          {answered && (
            <span className="inline-flex shrink-0 items-center gap-1 text-footnote font-semibold text-label">
              <Check strokeWidth={2.25} className="size-4 text-success" />
              Correct
            </span>
          )}
        </div>

        <div
          className={`flex min-h-10 items-center rounded-lg border border-divider bg-card px-3 py-1.5 text-footnote font-medium text-supporting transition-opacity duration-200 ${
            answered ? "opacity-60" : "opacity-100"
          }`}
        >
          Four haploid cells
        </div>
      </div>

      <DemoCursor
        x={cursorAtChoice ? "58%" : "82%"}
        y={cursorAtChoice ? "64%" : "84%"}
        pressed={clicking}
        visible={cursorVisible}
      />
    </div>
  );
}

export function HowItWorksStage({ step, label }: { step: StepId; label: string }) {
  const { ref, tick } = useDemoClock();

  return (
    <div ref={ref} role="img" aria-label={label} className={STAGE_SURFACE}>
      {step === "1" && <AddLessonStage tick={tick} />}
      {step === "2" && <ReadNotesStage tick={tick} />}
      {step === "3" && <TakeQuizStage tick={tick} />}
    </div>
  );
}
