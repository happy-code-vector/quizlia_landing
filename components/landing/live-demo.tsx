"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Check, ChevronLeft, ChevronRight, X } from "lucide-react";
import { demoSamples, type Sample, type SampleKind } from "@/content/demoSamples";

// Landing demo (no backend): pre-filled with a finished sample set on Frame 1 so there is
// zero empty dead space, with an anchored pointer inviting visitors to trigger another sample build.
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

  const steps = [
    `Reading the ${selected.kind}`,
    "Writing your notes",
    "Making flashcards and a quiz",
  ];

  const showGuidedCue = !hasSwitched && phase === "result";

  return (
    <div className={`ds-card w-full min-w-0 overflow-hidden p-4 sm:p-5 ${hero ? "rounded-[1.375rem]" : ""}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-footnote font-semibold text-supporting">Sample source</span>
        <span className="text-footnote text-supporting">Click a lesson to rebuild</span>
      </div>

      <div
        aria-label={`Current sample source: ${selected.url}`}
        className="mt-1.5 flex h-10 min-w-0 items-center gap-2.5 rounded-xl border border-divider bg-control/60 px-3"
      >
        <span className="tabular shrink-0 rounded bg-card px-1.5 py-0.5 text-footnote font-semibold text-rust shadow-2xs">
          {FORMAT_TAG[selected.kind]}
        </span>
        <span className="min-w-0 truncate text-subheadline text-label">{selected.url}</span>
      </div>

      <fieldset className="mt-3">
        <legend className="sr-only">Sample lessons</legend>
        <div className="flex flex-wrap items-center gap-2">
          {demoSamples.map((s, idx) => {
            const on = selected.id === s.id;
            const invite = showGuidedCue && idx === 1;
            const shortLabel = s.label.replace(/^(YouTube|PDF|Web page) · /, "");

            const chip = (
              <button
                key={s.id}
                type="button"
                aria-pressed={on}
                disabled={phase === "loading"}
                onClick={() => run(s)}
                className={`relative inline-flex h-[2.25rem] items-center gap-1.5 rounded-full px-3 text-footnote font-semibold text-label transition-[background-color,border-color,transform] duration-[140ms] ease-[cubic-bezier(0.23,1,0.32,1)] enabled:active:scale-[0.97] after:absolute after:-inset-y-[0.25rem] after:inset-x-0 after:content-[""] disabled:opacity-40 ${
                  on
                    ? "border-[1.5px] border-rust bg-card"
                    : invite
                      ? "border-[1.5px] border-rust bg-rust-wash/45 hover:bg-rust-wash"
                      : "border border-divider bg-card hover:bg-hover-fill"
                }`}
              >
                {on ? (
                  <Check aria-hidden="true" strokeWidth={2} className="size-3.5 text-rust" />
                ) : (
                  <span className="tabular text-footnote font-semibold text-supporting">
                    {FORMAT_TAG[s.kind]} ·
                  </span>
                )}
                <span>{shortLabel}</span>
              </button>
            );

            if (invite) {
              return (
                <span key={s.id} className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rust-wash px-2.5 py-1 text-footnote font-semibold text-rust-on-tint"
                  >
                    <span>Try this</span>
                    <ArrowRight strokeWidth={2.25} className="anim-nudge-x size-3.5" />
                  </span>
                  {chip}
                </span>
              );
            }

            return chip;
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
  const activeIndex = Math.max(0, TABS.findIndex((t) => t.id === tab));
  const thumbTranslate =
    activeIndex === 0 ? "translate-x-0" : activeIndex === 1 ? "translate-x-full" : "translate-x-[200%]";

  function onKeyDown(e: React.KeyboardEvent, index: number) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = TABS[(index + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) % TABS.length]!.id;
    onTab(next);
    refs.current[next]?.focus();
  }

  return (
    <div key={runKey} className="animate-[demo-in_200ms_cubic-bezier(0.2,0,0,1)]">
      <div role="tablist" aria-label="Study set" className="relative grid w-full max-w-[20.5rem] grid-cols-3 rounded-full bg-control p-1">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-card shadow-pill transition-transform duration-[180ms] ease-[cubic-bezier(0.23,1,0.32,1)] ${thumbTranslate}`}
        />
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
            className={`relative z-10 min-h-9 rounded-full px-2.5 text-subheadline font-semibold transition-colors duration-150 ${
              tab === t.id ? "text-label" : "text-supporting hover:text-label"
            }`}
          >
            {t.label}
          </button>
        ))}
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
    <div className="px-0.5 pt-0.5">
      <h3 className="font-serif text-title3 text-label">{sample.title}</h3>
      <dl className="mt-2 divide-y divide-divider">
        {sample.notes.map(([label, text]) => (
          <div
            key={label}
            className="grid gap-0.5 py-2.5 first:pt-2 last:pb-0.5 sm:grid-cols-[7.5rem_minmax(0,1fr)] sm:gap-3"
          >
            <dt className="text-subheadline font-semibold text-rust">{label}</dt>
            <dd className="text-subheadline leading-relaxed text-label">{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const roundIcon =
  "relative grid size-[2.125rem] place-items-center rounded-full border border-divider bg-card text-label transition-[border-color,transform] duration-[140ms] ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-input active:scale-[0.95] after:absolute after:-inset-[0.3125rem] after:content-['']";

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

const QUIZ_LETTERS = ["A", "B", "C", "D"];

function QuizPane({ sample }: { sample: Sample }) {
  const [picked, setPicked] = useState<number | null>(null);
  const { q, options, answer } = sample.quiz;
  const locked = picked !== null;
  return (
    <div>
      <h3 className="text-headline text-label">{q}</h3>
      <ul className="mt-2.5 space-y-1.5">
        {options.map((opt, j) => {
          const right = locked && j === answer;
          const wrong = locked && j === picked && j !== answer;
          return (
            <li key={opt}>
              <button
                type="button"
                disabled={locked}
                aria-pressed={picked === j}
                onClick={() => setPicked(j)}
                className={`group flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-2.5 py-2 text-left text-subheadline text-label transition-[background-color,transform,opacity] duration-[140ms] ease-[cubic-bezier(0.23,1,0.32,1)] disabled:cursor-default ${
                  right
                    ? "bg-control/75 font-semibold ring-1 ring-success"
                    : wrong
                      ? "bg-control/60 ring-1 ring-danger"
                      : locked
                        ? "opacity-50"
                        : "hover:bg-control/70 active:scale-[0.99]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {right ? (
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-success text-white">
                      <Check aria-hidden="true" strokeWidth={2.25} className="size-3.5" />
                    </span>
                  ) : wrong ? (
                    <span className="grid size-6 shrink-0 place-items-center rounded-full border border-danger bg-card text-danger">
                      <X aria-hidden="true" strokeWidth={2.25} className="size-3.5" />
                    </span>
                  ) : (
                    <span
                      className={`tabular grid size-6 shrink-0 place-items-center rounded-full border border-divider text-footnote font-semibold transition-colors ${
                        locked ? "text-supporting" : "bg-card text-supporting group-hover:border-rust group-hover:text-rust"
                      }`}
                    >
                      {QUIZ_LETTERS[j] ?? j + 1}
                    </span>
                  )}
                  <span className="font-medium">{opt}</span>
                </span>
                {right && <span className="shrink-0 text-footnote font-semibold text-label">Correct</span>}
                {wrong && <span className="shrink-0 text-footnote font-semibold text-supporting">Your pick</span>}
              </button>
            </li>
          );
        })}
      </ul>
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
