"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowRight, Check, ChevronLeft, ChevronRight, RefreshCw, X } from "lucide-react";
import { demoSamples, type Sample, type SampleKind } from "@/content/demoSamples";

// Landing demo (no backend): pre-filled with a finished sample set on Frame 1 so there is
// zero empty dead space, with a guided nudge inviting visitors to trigger another sample build.
// The bear appears only at state changes (generating, a right answer), never at rest.

type Phase = "loading" | "result";
type Tab = "notes" | "cards" | "quiz";

const STEP_MS = 620;
const FINISH_MS = 220;
const TABS: { id: Tab; label: string }[] = [
  { id: "notes", label: "Notes" },
  { id: "cards", label: "Flashcards" },
  { id: "quiz", label: "Quiz" },
];
const FORMAT_TAG: Record<SampleKind, string> = {
  video: "VIDEO",
  PDF: "PDF",
  page: "WEB",
};
const ease = "ease-[cubic-bezier(0.2,0,0,1)]";

export function LiveDemo({ hero = false }: { hero?: boolean }) {
  const [selected, setSelected] = useState<Sample>(demoSamples[0]!);
  const [phase, setPhase] = useState<Phase>("result");
  const [step, setStep] = useState(0);
  const [tab, setTab] = useState<Tab>("notes");
  const [runKey, setRunKey] = useState(0);
  const [hasSwitched, setHasSwitched] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  function run(sample: Sample) {
    if (phase === "loading") return;
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setHasSwitched(true);
    setSelected(sample);
    setPhase("loading");
    setStep(1);
    setTab("notes");
    setRunKey((k) => k + 1);
    timers.current.push(setTimeout(() => setStep(2), STEP_MS));
    timers.current.push(setTimeout(() => setStep(3), STEP_MS * 2));
    timers.current.push(setTimeout(() => setPhase("result"), STEP_MS * 3 + FINISH_MS));
  }

  function cycleNextSample() {
    const currentIndex = demoSamples.findIndex((s) => s.id === selected.id);
    const nextSample = demoSamples[(currentIndex + 1) % demoSamples.length]!;
    run(nextSample);
  }

  const steps = [
    `Reading the ${selected.kind}`,
    "Writing your notes",
    "Making flashcards and a quiz",
  ];

  const showGuidedCue = !hasSwitched && phase === "result";

  return (
    <div className={`ds-card w-full p-4 sm:p-5 ${hero ? "rounded-[1.375rem]" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="demo-link" className="text-subheadline font-semibold text-label">
          Lesson link or file <span className="font-normal text-supporting">(sample)</span>
        </label>
        <span className="text-footnote text-supporting">Ready to inspect</span>
      </div>

      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        <input
          id="demo-link"
          type="text"
          readOnly
          value={selected.url}
          className="h-11 w-full min-w-0 rounded-xl border border-input bg-card px-3 text-subheadline text-label sm:flex-1"
        />
        <button
          type="button"
          onClick={cycleNextSample}
          disabled={phase === "loading"}
          className={`inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full border border-divider bg-card px-4 text-subheadline font-semibold text-label transition-[border-color,background-color] duration-150 ${ease} hover:border-input active:bg-hover-fill disabled:opacity-40`}
        >
          <RefreshCw aria-hidden="true" strokeWidth={1.75} className="size-4 text-rust" />
          Try next sample
        </button>
      </div>

      <fieldset className="mt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <legend className="text-footnote font-semibold text-supporting">Sample lessons</legend>
          {showGuidedCue && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rust-wash px-2.5 py-0.5 text-footnote font-semibold text-rust-on-tint">
              <span>Pick another to watch it build</span>
              <ArrowDownRight aria-hidden="true" strokeWidth={2} className="anim-nudge-x size-3.5" />
            </span>
          )}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {demoSamples.map((s, idx) => {
            const on = selected.id === s.id;
            const invite = showGuidedCue && idx === 1;
            return (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                disabled={phase === "loading"}
                onClick={() => run(s)}
                className={`relative inline-flex h-[2.25rem] items-center gap-1.5 rounded-full px-3 text-footnote font-semibold text-label transition-colors duration-150 after:absolute after:-inset-y-[0.25rem] after:inset-x-0 after:content-[""] disabled:opacity-40 ${
                  on
                    ? "border-[1.5px] border-rust bg-card"
                    : invite
                      ? "border-[1.5px] border-rust/45 bg-rust-wash/50 hover:border-rust"
                      : "border border-divider bg-card hover:bg-hover-fill"
                }`}
              >
                {on ? (
                  <Check aria-hidden="true" strokeWidth={2} className="size-3.5 text-rust" />
                ) : (
                  <span className="tabular rounded bg-control px-1.5 py-0.5 text-footnote font-semibold text-supporting">
                    {FORMAT_TAG[s.kind]}
                  </span>
                )}
                <span>{s.label.replace(/^(YouTube|PDF|Web page) · /, "")}</span>
                {invite && (
                  <ArrowRight aria-hidden="true" strokeWidth={2} className="anim-nudge-x size-3.5 text-rust" />
                )}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="mt-3.5 border-t border-divider pt-3.5">
        {phase === "loading" ? (
          <div className="relative flex min-h-[14.5rem] flex-col justify-center gap-3.5">
            <Image
              src="/mascot/quizliai_mascot_think.webp"
              alt=""
              width={284}
              height={640}
              className="pointer-events-none absolute bottom-0 right-0 h-auto w-[4.25rem] sm:w-20"
            />
            <div role="status" aria-live="polite" className="sr-only">
              {steps[Math.min(step, 3) - 1]}
            </div>
            <ul className="space-y-3" aria-hidden="true">
              {steps.map((text, i) => {
                const lit = i < step;
                const done = i < step - 1;
                return (
                  <li
                    key={text}
                    className={`flex items-center gap-3 text-headline transition-colors duration-200 ${lit ? "text-label" : "text-supporting"}`}
                  >
                    {done ? (
                      <span className="grid size-6 place-items-center rounded-full bg-rust-wash">
                        <Check strokeWidth={2} className="size-4 text-rust" />
                      </span>
                    ) : lit ? (
                      <span className="size-6 rounded-full border-2 border-track border-b-rust motion-safe:animate-spin" />
                    ) : (
                      <span className="size-6 rounded-full border-2 border-track" />
                    )}
                    {text}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : (
          <ResultView sample={selected} tab={tab} onTab={setTab} runKey={runKey} />
        )}
      </div>
    </div>
  );
}

function ResultView({ sample, tab, onTab, runKey }: { sample: Sample; tab: Tab; onTab: (t: Tab) => void; runKey: number }) {
  const refs = useRef<Record<Tab, HTMLButtonElement | null>>({ notes: null, cards: null, quiz: null });

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = TABS[(index + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length]!.id;
    onTab(next);
    refs.current[next]?.focus();
  }

  return (
    <div key={runKey} className="animate-[demo-in_200ms_cubic-bezier(0.2,0,0,1)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div role="tablist" aria-label="Study set" className="inline-flex rounded-full bg-control p-1">
          {TABS.map((t, i) => (
            <button
              key={t.id}
              ref={(el) => {
                refs.current[t.id] = el;
              }}
              role="tab"
              id={`demo-tab-${t.id}`}
              aria-selected={tab === t.id}
              aria-controls={`demo-panel-${t.id}`}
              tabIndex={tab === t.id ? 0 : -1}
              type="button"
              onClick={() => onTab(t.id)}
              onKeyDown={(e) => onKeyDown(e, i)}
              className={`min-h-9 rounded-full px-3.5 text-subheadline font-semibold transition-colors duration-150 ${
                tab === t.id ? "bg-card text-label shadow-card" : "text-supporting hover:text-label"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <span className="text-footnote text-supporting">{sample.title}</span>
      </div>

      <div role="tabpanel" id={`demo-panel-${tab}`} aria-labelledby={`demo-tab-${tab}`} tabIndex={0} className="mt-3.5 rounded-lg">
        {tab === "notes" && <NotesPane sample={sample} />}
        {tab === "cards" && <FlashcardsPane key={`${sample.id}-${runKey}`} sample={sample} />}
        {tab === "quiz" && <QuizPane key={`${sample.id}-${runKey}`} sample={sample} />}
      </div>
    </div>
  );
}

function NotesPane({ sample }: { sample: Sample }) {
  return (
    <ul className="space-y-2">
      {sample.notes.map(([label, text]) => (
        <li
          key={label}
          className="relative overflow-hidden rounded-xl border border-black/[0.08] bg-paper px-3.5 py-2.5 pl-4 text-subheadline text-on-paper shadow-xs"
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary" />
          <span className="font-semibold text-rust-on-paper">{label}:</span> {text}
        </li>
      ))}
    </ul>
  );
}

const roundIcon =
  "relative grid size-[2.125rem] place-items-center rounded-full border border-divider bg-card text-label hover:border-input after:absolute after:-inset-[0.3125rem] after:content-['']";

function FlashcardsPane({ sample }: { sample: Sample }) {
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [q, a] = sample.cards[i]!;
  const go = (d: number) => {
    setFlipped(false);
    setI((n) => (n + d + sample.cards.length) % sample.cards.length);
  };
  const face =
    "study-face absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-2xl border border-black/[0.08] bg-paper p-5 text-center text-on-paper shadow-card";
  return (
    <div className="flex flex-col items-center">
      <button
        type="button"
        aria-pressed={flipped}
        aria-label={flipped ? `Answer: ${a}. Show question` : `Question: ${q}. Show answer`}
        onClick={() => setFlipped((f) => !f)}
        className="relative block h-44 w-full max-w-[28rem] rounded-2xl [perspective:1000px]"
      >
        <span data-flipped={flipped} className="study-flip absolute inset-0 block">
          <span aria-hidden="true" className={`${face} study-face-front`}>
            <span className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary" />
            <span className="font-serif text-title3">{q}</span>
          </span>
          <span aria-hidden="true" className={`${face} study-face-back`}>
            <span className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-success-on-paper" />
            <span className="text-footnote font-semibold uppercase tracking-wide text-success-on-paper">Answer</span>
            <span className="mt-1 text-title3 font-semibold">{a}</span>
          </span>
        </span>
      </button>
      <div className="mt-3 flex items-center gap-4">
        <button type="button" aria-label="Previous card" onClick={() => go(-1)} className={roundIcon}>
          <ChevronLeft aria-hidden="true" strokeWidth={1.75} className="size-5" />
        </button>
        <span className="tabular text-footnote font-medium text-supporting" aria-live="polite">
          {i + 1} of {sample.cards.length} · Tap card to flip
        </span>
        <button type="button" aria-label="Next card" onClick={() => go(1)} className={roundIcon}>
          <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5" />
        </button>
      </div>
    </div>
  );
}

function QuizPane({ sample }: { sample: Sample }) {
  const [picked, setPicked] = useState<number | null>(null);
  const { q, options, answer } = sample.quiz;
  const locked = picked !== null;
  return (
    <div>
      <h3 className="text-headline text-label">{q}</h3>
      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
        {options.map((opt, j) => {
          const right = locked && j === answer;
          const wrong = locked && j === picked && j !== answer;
          return (
            <button
              key={opt}
              type="button"
              disabled={locked}
              aria-pressed={picked === j}
              onClick={() => setPicked(j)}
              className={`flex min-h-11 items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-subheadline font-semibold text-label transition-colors duration-150 disabled:cursor-default ${
                right
                  ? "border-2 border-success bg-card"
                  : wrong
                    ? "border-2 border-danger bg-card"
                    : "border border-divider bg-card enabled:hover:border-input"
              }`}
            >
              <span>{opt}</span>
              {right && (
                <span className="inline-flex items-center gap-1 text-footnote text-label">
                  <Check aria-hidden="true" strokeWidth={2} className="size-4 text-success" />
                  Correct
                </span>
              )}
              {wrong && (
                <span className="inline-flex items-center gap-1 text-footnote text-label">
                  <X aria-hidden="true" strokeWidth={2} className="size-4 text-danger" />
                  Your pick
                </span>
              )}
            </button>
          );
        })}
      </div>
      {locked && (
        <div className="mt-3 flex items-center gap-3">
          {picked === answer && (
            <Image src="/mascot/quizliai_mascot_thumbs_up.webp" alt="" width={328} height={640} className="h-auto w-10 shrink-0" />
          )}
          <p className="text-subheadline font-semibold text-label" aria-live="polite">
            {picked === answer
              ? "Right. Your own lessons get quizzed the same way."
              : "Not this time. That is why the quiz comes before the test."}
          </p>
        </div>
      )}
    </div>
  );
}
