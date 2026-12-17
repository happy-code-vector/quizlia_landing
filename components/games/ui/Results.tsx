import { useEffect, useRef, useState } from "react";
import type { MissCard } from "./MissSheet";
import Scene from "./Scene";
import { useReducedMotion } from "./useGameEnv";

type ResultsProps = {
  /** Number of cards right on the first try, and out of how many. */
  firstTry: number;
  total: number;
  /** Any miss at all in the run (decides the bear's pose and the headline). */
  anyMiss: boolean;
  reviewCards: MissCard[];
  onQuiz: (cardIds: string[]) => void;
  onPlayAgain: () => void;
  onDone: () => void;
  /** Words after "N of M" in the score line. Default: "right on the first try". */
  scoreSuffix?: string;
  /** Headline and line under it, when a game needs its own (a timed round with no answers). */
  headline?: string;
  sub?: string;
};

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];
const SHOWN = 3; // density cap: at most three cards on screen, the rest go into the quiz

export function resultsHeadline(reviewCount: number, anyMiss: boolean, total: number, suffix = "on the first try"): string {
  if (!anyMiss) return `All ${total} ${suffix}`;
  if (reviewCount === 0) return "Nothing left to revisit";
  return `${WORDS[reviewCount] ?? String(reviewCount)} to revisit`;
}

/** Counts from 0 to target once, about 600ms, eased. Instant with reduced motion. */
function useCountUp(target: number, reduced: boolean): number {
  const [value, setValue] = useState(reduced ? target : 0);
  useEffect(() => {
    if (reduced || target === 0) {
      const raf = requestAnimationFrame(() => setValue(target));
      return () => cancelAnimationFrame(raf);
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start - 250) / 600);
      const eased = p <= 0 ? 0 : 1 - Math.pow(1 - p, 3);
      setValue(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, reduced]);
  return value;
}

export default function Results({
  firstTry,
  total,
  anyMiss,
  reviewCards,
  onQuiz,
  onPlayAgain,
  onDone,
  scoreSuffix = "right on the first try",
  headline,
  sub,
}: ResultsProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [bearOk, setBearOk] = useState(true);
  const reduced = useReducedMotion();
  const shownCount = useCountUp(firstTry, reduced);
  const shown = reviewCards.slice(0, SHOWN);
  const more = reviewCards.length - shown.length;

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="qg-root qg-root--scene">
      <Scene />
      <main className="qg-results" lang="en">
        <div className="qg-results__head">
          {bearOk ? (
            <img
              className="qg-results__bear"
              src={anyMiss ? "/mascot/quizliai_mascot_think.webp" : "/mascot/quizliai_mascot_celebrate.webp"}
              alt=""
              onError={() => setBearOk(false)}
            />
          ) : null}
          <h1 ref={headingRef} tabIndex={-1} className="qg-results__title">
            {headline ?? resultsHeadline(reviewCards.length, anyMiss, total, scoreSuffix === "right" ? "right" : "on the first try")}
          </h1>
          {sub ? (
            <p className="qg-results__sub">{sub}</p>
          ) : anyMiss ? (
            <p className="qg-results__sub" aria-label={`${firstTry} of ${total} ${scoreSuffix}`}>
              <span className="qg-results__count qg-num" aria-hidden="true">{shownCount}</span>
              <span aria-hidden="true"> of {total} {scoreSuffix}</span>
            </p>
          ) : (
            <p className="qg-results__sub">Nothing to revisit from this deck.</p>
          )}
        </div>

        {shown.length > 0 ? (
          <section className="qg-results__review" aria-labelledby="qg-review-title">
            <h2 id="qg-review-title" className="qg-vh">Worth another look</h2>
            <ul className="qg-results__list">
              {shown.map((c, i) => (
                <li key={c.id} className="qg-paper qg-review" style={{ ["--i" as string]: i, ["--tilt" as string]: i % 2 ? "0.6deg" : "-0.6deg" }}>
                  <span className="qg-paper__rule" aria-hidden="true" />
                  <span className="qg-review__term">{c.term}</span>
                  <span className="qg-review__def">{c.definition}</span>
                </li>
              ))}
            </ul>
            {more > 0 ? <p className="qg-results__more">and {more} more in the quiz</p> : null}
          </section>
        ) : null}

        <div className="qg-results__actions">
          {reviewCards.length > 0 ? (
            <>
              <button type="button" className="qg-btn qg-btn--primary" onClick={() => onQuiz(reviewCards.map((c) => c.id))}>
                Quiz me on {reviewCards.length === 1 ? "this one" : `these ${(WORDS[reviewCards.length] ?? String(reviewCards.length)).toLowerCase()}`}
              </button>
              <div className="qg-results__actions-row">
                <button type="button" className="qg-btn qg-btn--text" onClick={onPlayAgain}>Play again</button>
                <button type="button" className="qg-btn qg-btn--text" onClick={onDone}>Done</button>
              </div>
            </>
          ) : (
            <>
              {/* Nothing to revisit: Done is the one primary so the next step stays obvious. */}
              <button type="button" className="qg-btn qg-btn--primary" onClick={onDone}>Done</button>
              <div className="qg-results__actions-row">
                <button type="button" className="qg-btn qg-btn--text" onClick={onPlayAgain}>Play again</button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
