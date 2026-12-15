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

function mascotFor(state: "idle" | "correct" | "wrong" | "done"): MascotPose {
  switch (state) {
    case "correct":
      return {
        src: "/mascot/quizliai_mascot_celebrate.webp",
        alt: "QuizliAI bear celebrating a right answer",
      };
    case "wrong":
      return {
        src: "/mascot/quizliai_mascot_wave.webp",
        alt: "QuizliAI bear encouraging you to review the card",
      };
    case "done":
      return {
        src: "/mascot/quizliai_mascot_thumbs_up.webp",
        alt: "QuizliAI bear giving a thumbs up",
      };
    default:
      return {
        src: "/mascot/quizliai_mascot_think.webp",
        alt: "QuizliAI bear thinking over a study card",
      };
  }
}

/**
 * Playable 3-card True/False warmup desk embedded in the /arcade hero so
 * visitors immediately feel the tactile paper-card loop before picking a game.
 */
export function ArcadeHeroDemo() {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [finished, setFinished] = useState(false);

  const card = WARMUP_CARDS[index];
  const isCorrect = picked !== null && picked === card.answer;
  const poseKey: "idle" | "correct" | "wrong" | "done" = finished
    ? "done"
    : picked === null
      ? "idle"
      : isCorrect
        ? "correct"
        : "wrong";
  const mascot = mascotFor(poseKey);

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
    <div className="arcade-reveal relative mx-auto w-full max-w-[30rem]" style={{ "--reveal-delay": "100ms" } as React.CSSProperties}>
      {/* Layered paper deck back-cards for tactile depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 -bottom-3 top-4 rotate-[2.2deg] rounded-2xl border border-black/[0.08] bg-paper-back-2 shadow-sm dark:border-white/[0.08]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2 -bottom-1.5 top-2 -rotate-[1.4deg] rounded-2xl border border-black/[0.08] bg-paper-back-1 shadow-sm dark:border-white/[0.08]"
      />

      {/* Active top warm paper card */}
      <div className="relative overflow-hidden rounded-2xl border border-black/[0.10] bg-paper p-5 text-on-paper shadow-[var(--card-shadow-raised)] sm:p-6 dark:border-white/[0.12]">
        {/* Top ruled accent stripe */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-rust via-chart-4 to-chart-3 opacity-80"
        />

        {/* Header row: deck label + live mascot + streak */}
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-rust">
              Try a 10-second warmup
            </p>
            <p className="mt-0.5 truncate text-footnote font-medium text-on-paper-supporting">
              Cellular Biology · Sample Deck
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {streak > 0 && !finished && (
              <span className="anim-pop inline-flex items-center gap-1 rounded-full bg-rust/12 px-2.5 py-1 text-[12px] font-bold text-rust tabular">
                <Flame className="size-3.5" strokeWidth={2.25} />
                {streak}
              </span>
            )}
            <div className="relative flex size-14 shrink-0 items-center justify-center rounded-2xl bg-paper-back-2/90 p-1">
              <Image
                key={poseKey}
                src={mascot.src}
                alt={mascot.alt}
                width={52}
                height={52}
                className={`size-12 object-contain ${poseKey === "idle" ? "arcade-float" : "anim-pop"}`}
              />
            </div>
          </div>
        </div>

        {/* Progress bar dots */}
        <div className="mt-4 flex items-center gap-1.5" aria-label="Warmup progress">
          {WARMUP_CARDS.map((c, i) => {
            const done = finished || i < index || (i === index && picked !== null);
            const current = !finished && i === index;
            return (
              <span
                key={c.id}
                className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                  done
                    ? "bg-rust"
                    : current
                      ? "bg-rust/35"
                      : "bg-black/[0.09]"
                }`}
              />
            );
          })}
          <span className="ml-1.5 text-[11px] font-semibold text-on-paper-supporting tabular">
            {finished ? `${WARMUP_CARDS.length}/${WARMUP_CARDS.length}` : `${index + 1}/${WARMUP_CARDS.length}`}
          </span>
        </div>

        {finished ? (
          <div className="mt-5 flex flex-col gap-4" aria-live="polite">
            <div>
              <p className="font-serif text-[1.5rem] leading-tight text-on-paper">
                {score === WARMUP_CARDS.length
                  ? "3 for 3 — you're warmed up."
                  : `${score} of ${WARMUP_CARDS.length} right — ready to play.`}
              </p>
              <p className="mt-1.5 text-subheadline text-on-paper-supporting">
                Every game below runs on this same 14-card deck—or turns your own notes into rounds in seconds.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link
                href="/arcade/truefalse"
                className="btn-primary h-11 px-5 text-subheadline"
              >
                Play full True or False
                <ArrowRight className="size-4" strokeWidth={2} />
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-black/12 bg-paper-back-1 px-4 text-subheadline font-semibold text-on-paper transition-colors hover:border-black/25 hover:bg-paper-back-2"
              >
                <RotateCcw className="size-3.5" strokeWidth={2} />
                Replay
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5">
            {/* Ruled statement block */}
            <div className="rounded-xl border border-black/[0.07] bg-paper-back-1/65 px-4 py-4">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-on-paper-supporting">
                True or False?
              </p>
              <p className="mt-1.5 font-serif text-[1.2rem] leading-snug text-on-paper sm:text-[1.3rem]">
                {card.statement}
              </p>
            </div>

            {/* Tactile True / False controls */}
            {picked === null ? (
              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handlePick(false)}
                  className="group flex min-h-12 items-center justify-center gap-2 rounded-xl border border-black/12 bg-white px-4 text-[15px] font-semibold text-on-paper shadow-[0_2px_0_rgb(0_0_0/0.08)] transition-all duration-150 hover:-translate-y-0.5 hover:border-warning-on-paper/60 hover:text-warning-on-paper active:translate-y-0.5 active:shadow-none"
                >
                  <X className="size-4" strokeWidth={2.25} />
                  False
                </button>
                <button
                  type="button"
                  onClick={() => handlePick(true)}
                  className="group flex min-h-12 items-center justify-center gap-2 rounded-xl border border-black/12 bg-white px-4 text-[15px] font-semibold text-on-paper shadow-[0_2px_0_rgb(0_0_0/0.08)] transition-all duration-150 hover:-translate-y-0.5 hover:border-success-on-paper/60 hover:text-success-on-paper active:translate-y-0.5 active:shadow-none"
                >
                  <Check className="size-4" strokeWidth={2.25} />
                  True
                </button>
              </div>
            ) : (
              <div
                aria-live="polite"
                className={`mt-4 rounded-xl border px-3.5 py-3 transition-all ${
                  isCorrect
                    ? "border-success-on-paper/35 bg-success-on-paper/[0.08]"
                    : "border-warning-on-paper/35 bg-warning-on-paper/[0.08]"
                }`}
              >
                <p className="text-[13px] font-medium leading-snug text-on-paper">
                  {isCorrect ? card.rightNote : card.missNote}
                </p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="mt-2.5 inline-flex min-h-10 items-center gap-1.5 rounded-full bg-on-paper px-4 text-[13px] font-semibold text-paper transition-transform hover:scale-[1.01] active:scale-[0.98]"
                >
                  {index + 1 >= WARMUP_CARDS.length ? "See warmup score" : "Next card"}
                  <ArrowRight className="size-3.5" strokeWidth={2.25} />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
