"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Flame, RotateCcw, X } from "lucide-react";

interface WarmupCard {
  id: string;
  statement: string;
  answer: boolean;
  rightNote: string;
  missNote: string;
}

const WARMUP_CARDS: WarmupCard[] = [
  {
    id: "mito",
    statement: "Mitochondria generate most of the cell's chemical energy.",
    answer: true,
    rightNote: "Right — mitochondria power most biochemical reactions in the cell.",
    missNote: "Actually true — mitochondria produce most of the cell's ATP energy.",
  },
  {
    id: "ribo",
    statement: "Ribosomes break down cellular waste using digestive enzymes.",
    answer: false,
    rightNote: "Good catch — lysosomes break down waste; ribosomes build proteins.",
    missNote: "That's the lysosome — ribosomes translate mRNA to assemble proteins.",
  },
  {
    id: "chloro",
    statement: "Chloroplasts convert sunlight into sugars during photosynthesis.",
    answer: true,
    rightNote: "Spot on — chloroplasts turn light energy into sugars in plant cells.",
    missNote: "Actually true — chloroplasts run photosynthesis in plant cells.",
  },
];

type MascotPose = {
  src: string;
  alt: string;
};

function mascotFor(state: "correct" | "wrong" | "done"): MascotPose {
  if (state === "correct") {
    return {
      src: "/mascot/quizliai_mascot_celebrate.webp",
      alt: "QuizliAI bear celebrating a right answer",
    };
  }
  if (state === "done") {
    return {
      src: "/mascot/quizliai_mascot_thumbs_up.webp",
      alt: "QuizliAI bear giving a thumbs up",
    };
  }
  return {
    src: "/mascot/quizliai_mascot_think.webp",
    alt: "QuizliAI bear thinking over a study card",
  };
}

/**
 * Playable 3-card True/False warmup desk embedded in the /arcade hero.
 * Follows QuizliAI's state-change-only bear rule: no bear appears while idle;
 * the bear enters only when an answer state or round completion occurs.
 */
export function ArcadeHeroDemo() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  const card = WARMUP_CARDS[index]!;
  const isCorrect = picked !== null && picked === card.answer;
  const poseState: "correct" | "wrong" | "done" | null = finished
    ? score === WARMUP_CARDS.length
      ? "done"
      : "wrong"
    : picked === null
      ? null
      : isCorrect
        ? "correct"
        : "wrong";
  const mascot = poseState ? mascotFor(poseState) : null;

  const handlePick = (choice: boolean) => {
    if (picked !== null || finished) return;
    setPicked(choice);
    if (choice === card.answer) {
      setScore((s) => s + 1);
      setStreak((st) => st + 1);
    } else {
      setStreak(0);
    }
  };

  const handleNext = () => {
    if (index + 1 >= WARMUP_CARDS.length) {
      setFinished(true);
      setPicked(null);
      return;
    }
    setIndex((i) => i + 1);
    setPicked(null);
  };

  const handleReset = () => {
    setIndex(0);
    setPicked(null);
    setScore(0);
    setStreak(0);
    setFinished(false);
  };

  return (
    <div className="relative mx-auto w-full max-w-[30rem]">
      {/* Layered paper deck back-cards for tactile depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 -bottom-3 top-4 rotate-[2.2deg] rounded-2xl border border-black/[0.08] bg-paper-back-2 shadow-sm dark:border-white/[0.08]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 -bottom-1.5 top-2 -rotate-[1.4deg] rounded-2xl border border-black/[0.08] bg-paper-back-1 shadow-sm dark:border-white/[0.08]"
      />

      {/* Active top warm paper card with left index-card rust margin rule */}
      <div className="relative overflow-hidden rounded-2xl border border-black/[0.10] bg-paper p-5 pl-6 text-on-paper shadow-[var(--card-shadow-raised)] sm:p-6 sm:pl-7 dark:border-white/[0.12]">
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary" />

        {/* Header row: deck label + state-change-only mascot / streak */}
        <div className="flex min-h-12 items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-footnote font-semibold uppercase tracking-wider text-rust-on-paper">
              Try a 10-second warmup
            </p>
            <p className="mt-0.5 truncate text-footnote font-medium text-on-paper-supporting">
              Cellular Biology · Sample Deck
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {streak > 0 && !finished && (
              <span className="anim-pop inline-flex items-center gap-1 rounded-full bg-rust/12 px-2.5 py-1 text-footnote font-semibold text-rust-on-paper tabular">
                <Flame className="size-3.5" strokeWidth={2.25} />
                {streak}
              </span>
            )}
            {mascot && (
              <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-paper-back-2/90 p-1">
                <Image
                  key={poseState}
                  src={mascot.src}
                  alt={mascot.alt}
                  width={44}
                  height={44}
                  className="anim-pop size-10 object-contain"
                />
              </div>
            )}
          </div>
        </div>

        {/* Progress bar */}
        <div className="mt-4 flex items-center gap-1.5" aria-label="Warmup progress">
          {WARMUP_CARDS.map((c, i) => {
            const done = finished || i < index || (i === index && picked !== null);
            const current = !finished && i === index;
            return (
              <span
                key={c.id}
                className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                  done ? "bg-primary" : current ? "bg-primary/35" : "bg-black/[0.09]"
                }`}
              />
            );
          })}
          <span className="ml-1.5 text-footnote font-semibold text-on-paper-supporting tabular">
            {finished ? `${WARMUP_CARDS.length}/${WARMUP_CARDS.length}` : `${index + 1}/${WARMUP_CARDS.length}`}
          </span>
        </div>

        {finished ? (
          <div className="mt-5 flex flex-col gap-4" aria-live="polite">
            <div>
              <p className="font-serif text-title2 leading-tight text-on-paper">
                {score === WARMUP_CARDS.length
                  ? "All 3 on the first try."
                  : `${score} of ${WARMUP_CARDS.length} right.`}
              </p>
              <p className="mt-1.5 text-subheadline text-on-paper-supporting">
                Every game below runs on this same 14-card deck — or turns your own notes into rounds in seconds.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/arcade/truefalse" className="btn-primary h-11 px-5 text-subheadline">
                Play full True or False
                <ArrowRight className="size-4" strokeWidth={2} />
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-black/15 bg-paper-back-1 px-4 text-subheadline font-semibold text-on-paper transition-colors hover:border-black/25 hover:bg-paper-back-2"
              >
                <RotateCcw className="size-3.5" strokeWidth={2} />
                Replay
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            {/* Ruled statement block */}
            <div className="rounded-xl border border-black/[0.08] bg-paper-back-1/75 px-4 py-4">
              <p className="text-footnote font-semibold uppercase tracking-wider text-on-paper-supporting">
                True or False
              </p>
              <p className="mt-1.5 font-serif text-title3 leading-snug text-on-paper">
                {card.statement}
              </p>
            </div>

            {/* Tactile True / False controls */}
            {picked === null ? (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handlePick(false)}
                  className="group flex min-h-12 items-center justify-center gap-2 rounded-xl border border-black/15 bg-paper-back-1 px-4 text-subheadline font-semibold text-on-paper shadow-[0_2px_0_rgb(0_0_0/0.08)] transition-all duration-150 hover:-translate-y-0.5 hover:border-warning-on-paper/60 hover:text-warning-on-paper active:translate-y-0.5 active:shadow-none"
                >
                  <X className="size-4" strokeWidth={2.25} />
                  False
                </button>
                <button
                  type="button"
                  onClick={() => handlePick(true)}
                  className="group flex min-h-12 items-center justify-center gap-2 rounded-xl border border-black/15 bg-paper-back-1 px-4 text-subheadline font-semibold text-on-paper shadow-[0_2px_0_rgb(0_0_0/0.08)] transition-all duration-150 hover:-translate-y-0.5 hover:border-success-on-paper/60 hover:text-success-on-paper active:translate-y-0.5 active:shadow-none"
                >
                  <Check className="size-4" strokeWidth={2.25} />
                  True
                </button>
              </div>
            ) : (
              <div
                aria-live="polite"
                className={`mt-4 rounded-xl border px-3.5 py-3 transition-colors ${
                  isCorrect
                    ? "border-success-on-paper/35 bg-success-on-paper/[0.08]"
                    : "border-warning-on-paper/35 bg-warning-on-paper/[0.08]"
                }`}
              >
                <p className="text-subheadline font-medium leading-snug text-on-paper">
                  {isCorrect ? card.rightNote : card.missNote}
                </p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="mt-2.5 inline-flex min-h-11 items-center gap-1.5 rounded-full bg-on-paper px-4 text-subheadline font-semibold text-paper transition-transform hover:scale-[1.01] active:scale-[0.98]"
                >
                  {index + 1 >= WARMUP_CARDS.length ? "See warmup score" : "Next card"}
                  <ArrowRight className="size-4" strokeWidth={2.25} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
