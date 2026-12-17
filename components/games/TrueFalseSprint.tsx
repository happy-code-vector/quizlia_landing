"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { closeGame, hapticFeedback, postResult, requestExplain, requestQuiz } from "@/lib/games/bridge";
import { initAudio, playMatch, playMiss, playTap } from "@/lib/games/sound";
import type { Flashcard, StudyDeck, TrueFalseResult } from "@/lib/games/types";
import EmptyState from "@/components/games/ui/EmptyState";
import GameBar from "@/components/games/ui/GameBar";
import { CheckIcon, CrossIcon } from "@/components/games/ui/Icons";
import MissSheet from "@/components/games/ui/MissSheet";
import Results from "@/components/games/ui/Results";
import Scene from "@/components/games/ui/Scene";
import { needsHyphens, useReducedMotion } from "@/components/games/ui/useGameEnv";

const ROUND_DURATION_MS = 60_000;
/** A right answer shows its check, then the card slides to the side it was sent to. */
const HIT_HOLD_MS = 380;
const SLIDE_OUT_MS = 200;
/** A wrong answer shows its x this long before the sheet explains it. The clock is stopped. */
const MISS_HOLD_MS = 700;
const SWIPE_COMMIT_PX = 90;
const MIN_CARDS = 4;

export type StatementPrompt = {
  card: Flashcard;
  shownDefinition: string;
  isTrue: boolean;
};

export function createNextStatement(
  cards: readonly Flashcard[],
  previousCardId: string | null,
  rng: () => number = Math.random
): StatementPrompt {
  const candidates = cards.length > 1 ? cards.filter((c) => c.id !== previousCardId) : [...cards];
  const card = candidates[Math.floor(rng() * candidates.length)] ?? cards[0]!;

  const isTrue = rng() < 0.5;
  if (isTrue) return { card, shownDefinition: card.definition, isTrue: true };

  // A "false" statement must show a definition that really differs from the card's own.
  const own = card.definition.trim().toLowerCase();
  const others = cards.filter((c) => c.id !== card.id && c.definition.trim().toLowerCase() !== own);
  const distractor = others[Math.floor(rng() * others.length)] ?? card;
  return {
    card,
    shownDefinition: distractor.definition,
    isTrue: distractor.definition.trim().toLowerCase() === own,
  };
}

type Stats = Record<string, { shown: number; correct: number }>;

export function buildTrueFalseResult(
  deck: StudyDeck,
  stats: Stats,
  totalStatements: number,
  correct: number,
  startMs: number,
  endMs: number
): TrueFalseResult {
  const perCard = deck.cards
    .map((card) => {
      const st = stats[card.id];
      if (!st || st.shown === 0) return null;
      return { cardId: card.id, shown: st.shown, correct: st.correct };
    })
    .filter((x): x is { cardId: string; shown: number; correct: number } => x !== null);
  return {
    gameId: "true_false",
    noteId: deck.noteId,
    profileId: deck.profileId,
    startedAt: new Date(startMs).toISOString(),
    finishedAt: new Date(endMs).toISOString(),
    durationMs: Math.max(0, endMs - startMs),
    totalStatements,
    correct,
    accuracy: totalStatements > 0 ? Math.round((correct / totalStatements) * 100) / 100 : 0,
    perCard,
    reviewCardIds: perCard.filter((p) => p.shown > p.correct).map((p) => p.cardId),
  };
}

type Feedback = { kind: "hit" | "miss"; choice: boolean } | null;
type PendingMiss = { statement: StatementPrompt; choice: boolean };

export default function TrueFalseSprint({ deck }: { deck: StudyDeck }) {
  const tooSmall = deck.cards.length < MIN_CARDS;
  const reduced = useReducedMotion();

  const [phase, setPhase] = useState<"ready" | "playing" | "finished">("ready");
  const [statement, setStatement] = useState<StatementPrompt | null>(() =>
    tooSmall ? null : createNextStatement(deck.cards, null)
  );
  const [statementKey, setStatementKey] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [slide, setSlide] = useState<"left" | "right" | null>(null);
  const [drag, setDrag] = useState(0);
  const [pendingMiss, setPendingMiss] = useState<PendingMiss | null>(null);
  const [total, setTotal] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [stats, setStats] = useState<Stats>({});
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [finishedAt, setFinishedAt] = useState<number | null>(null);

  const elapsedRef = useRef(0);
  const statementRef = useRef(statement);
  const lockedRef = useRef(false);
  const holdRef = useRef(false);    // a wrong answer is showing its x or being explained
  const dragStartRef = useRef<number | null>(null);
  const postedRef = useRef(false);
  const soundRef = useRef(soundOn);
  const reducedRef = useRef(reduced);
  const running = phase === "playing" && !paused && !pendingMiss;
  const runningRef = useRef(running);

  useLayoutEffect(() => {
    statementRef.current = statement;
    soundRef.current = soundOn;
    reducedRef.current = reduced;
    runningRef.current = running;
  });

  const finish = useCallback(() => {
    lockedRef.current = true;
    setFinishedAt(Date.now());
    setPhase("finished");
  }, []);

  // The round clock. It stops while paused, while a wrong answer shows its x, and while the
  // sheet explains it, so a miss never costs the player time.
  useEffect(() => {
    if (phase !== "playing") return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      if (runningRef.current && !holdRef.current) {
        elapsedRef.current = Math.min(ROUND_DURATION_MS, elapsedRef.current + dt);
        setElapsed(elapsedRef.current);
        if (elapsedRef.current >= ROUND_DURATION_MS) {
          finish();
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finish, phase]);

  const nextStatement = useCallback((prevId: string) => {
    if (elapsedRef.current >= ROUND_DURATION_MS) return;
    const next = createNextStatement(deck.cards, prevId);
    statementRef.current = next;
    setStatement(next);
    setStatementKey((k) => k + 1);
    setFeedback(null);
    setSlide(null);
    setDrag(0);
    lockedRef.current = false;
  }, [deck.cards]);

  const answer = useCallback((choice: boolean) => {
    const current = statementRef.current;
    if (!runningRef.current || lockedRef.current || !current) return;
    initAudio();
    lockedRef.current = true;
    setDrag(0);
    dragStartRef.current = null;
    const right = choice === current.isTrue;
    setTotal((n) => n + 1);
    if (right) setCorrect((n) => n + 1);
    setStats((prev) => {
      const s = prev[current.card.id] ?? { shown: 0, correct: 0 };
      return { ...prev, [current.card.id]: { shown: s.shown + 1, correct: s.correct + (right ? 1 : 0) } };
    });
    if (right) {
      hapticFeedback("success");
      playMatch(soundRef.current);
      setFeedback({ kind: "hit", choice });
      if (reducedRef.current) {
        window.setTimeout(() => nextStatement(current.card.id), 250);
      } else {
        window.setTimeout(() => setSlide(choice ? "right" : "left"), HIT_HOLD_MS);
        window.setTimeout(() => nextStatement(current.card.id), HIT_HOLD_MS + SLIDE_OUT_MS);
      }
      return;
    }
    hapticFeedback("warning");
    playMiss(soundRef.current);
    holdRef.current = true;
    setFeedback({ kind: "miss", choice });
    window.setTimeout(() => setPendingMiss({ statement: current, choice }), MISS_HOLD_MS);
  }, [nextStatement]);

  const handleMissContinue = useCallback(() => {
    if (!pendingMiss) return;
    const cardId = pendingMiss.statement.card.id;
    setPendingMiss(null);
    holdRef.current = false;
    nextStatement(cardId);
  }, [nextStatement, pendingMiss]);

  const start = () => {
    initAudio();
    hapticFeedback("light");
    playTap(soundOn);
    const first = createNextStatement(deck.cards, null);
    statementRef.current = first;
    elapsedRef.current = 0;
    lockedRef.current = false;
    holdRef.current = false;
    postedRef.current = false;
    setStatement(first);
    setStatementKey((k) => k + 1);
    setElapsed(0);
    setPaused(false);
    setFeedback(null);
    setSlide(null);
    setDrag(0);
    setPendingMiss(null);
    setTotal(0);
    setCorrect(0);
    setStats({});
    setStartedAt(Date.now());
    setFinishedAt(null);
    setPhase("playing");
  };

  // Keyboard: Left or F answers False, Right or T answers True; Space or P pauses.
  useEffect(() => {
    if (tooSmall || phase !== "playing") return;
    const onKey = (e: KeyboardEvent) => {
      if (pendingMiss) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const k = e.key;
      if ((k === " " && target?.tagName !== "BUTTON") || k === "p" || k === "P") {
        e.preventDefault();
        setPaused((v) => !v);
        return;
      }
      if (paused) {
        if (k === "Escape") { e.preventDefault(); setPaused(false); }
        return;
      }
      if (k === "ArrowLeft" || k === "f" || k === "F") {
        e.preventDefault();
        answer(false);
      } else if (k === "ArrowRight" || k === "t" || k === "T") {
        e.preventDefault();
        answer(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [answer, paused, pendingMiss, phase, tooSmall]);

  if (tooSmall) return <EmptyState minCards={MIN_CARDS} onDone={closeGame} />;

  if (phase === "finished") {
    const startMs = startedAt ?? Date.now() - ROUND_DURATION_MS;
    const result = buildTrueFalseResult(deck, stats, total, correct, startMs, finishedAt ?? Date.now());
    const sendOnce = () => {
      if (postedRef.current) return;
      postedRef.current = true;
      postResult(result);
    };
    const none = result.totalStatements === 0;
    return (
      <Results
        firstTry={result.correct}
        total={result.totalStatements}
        anyMiss={result.correct < result.totalStatements}
        scoreSuffix="right"
        headline={none ? "Time's up" : undefined}
        sub={none ? "No cards answered this round." : undefined}
        reviewCards={deck.cards.filter((c) => result.reviewCardIds.includes(c.id))}
        onQuiz={(ids) => { hapticFeedback("light"); sendOnce(); requestQuiz(ids); }}
        onPlayAgain={start}
        onDone={() => { hapticFeedback("light"); sendOnce(); closeGame(); }}
      />
    );
  }

  const ready = phase === "ready";
  const tilt = Math.max(-8, Math.min(8, drag * 0.05));
  const lean: "left" | "right" | null = drag <= -24 ? "left" : drag >= 24 ? "right" : null;
  const secondsLeft = Math.max(0, Math.ceil((ROUND_DURATION_MS - elapsed) / 1000));

  return (
    <div className="qg-root qg-root--scene tf" lang="en">
      <Scene />
      <div className="qg-stage tf-stage" inert={pendingMiss || paused ? true : undefined}>
        <GameBar
          title="True or False"
          position={ready ? "One minute" : `Card ${total + (feedback ? 0 : 1)}`}
          progress={elapsed / ROUND_DURATION_MS}
          progressLabel={`${secondsLeft} seconds left`}
          soundOn={soundOn}
          onToggleSound={() => setSoundOn((v) => !v)}
          onClose={closeGame}
          paused={paused}
          onTogglePause={ready ? undefined : () => setPaused((v) => !v)}
        />

        <div className="tf-table">
          <div className="tf-deck" aria-hidden="true">
            <span className="qg-paper tf-deck__sheet tf-deck__sheet--2" />
            <span className="qg-paper tf-deck__sheet tf-deck__sheet--1" />
          </div>
          {ready ? (
            <div className="qg-paper tf-card tf-card--intro">
              <span className="tf-card__rule" aria-hidden="true" />
              <h2 className="tf-card__term">One minute, one question</h2>
              <p className="tf-card__def">Each card shows a term with a definition. Say whether the definition belongs to that term.</p>
            </div>
          ) : statement ? (
            <div
              key={statementKey}
              className="qg-paper tf-card"
              data-state={feedback?.kind}
              data-slide={slide ?? undefined}
              data-lean={lean ?? undefined}
              style={slide ? undefined : { transform: `translateX(${drag}px) rotate(${tilt - 0.6}deg)` }}
              aria-live="polite"
              onPointerDown={(e) => {
                if (lockedRef.current || paused) return;
                dragStartRef.current = e.clientX;
                try { (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
              }}
              onPointerMove={(e) => {
                if (dragStartRef.current === null) return;
                setDrag(e.clientX - dragStartRef.current);
              }}
              onPointerUp={() => {
                if (dragStartRef.current === null) return;
                dragStartRef.current = null;
                if (drag >= SWIPE_COMMIT_PX) answer(true);
                else if (drag <= -SWIPE_COMMIT_PX) answer(false);
                else setDrag(0);
              }}
              onPointerCancel={() => { dragStartRef.current = null; setDrag(0); }}
            >
              <span className="tf-card__rule" aria-hidden="true" />
              <h2 className={`tf-card__term${needsHyphens(statement.card.term) ? " qg-hyphen" : ""}`}>{statement.card.term}</h2>
              <p className="tf-card__def">{statement.shownDefinition}</p>
              {feedback?.kind === "hit" ? <span className="mf-badge mf-badge--hit tf-badge"><CheckIcon /></span> : null}
              {feedback?.kind === "miss" && !pendingMiss ? <span className="mf-badge mf-badge--miss tf-badge"><CrossIcon /></span> : null}
            </div>
          ) : null}
        </div>

        {ready ? (
          <div className="tf-actions">
            <button type="button" className="qg-btn qg-btn--primary" onClick={start}>Start</button>
          </div>
        ) : (
          <div className="tf-actions tf-actions--answer" role="group" aria-label="Answer">
            <button
              type="button"
              className="qg-btn qg-btn--secondary tf-answer"
              data-lean={lean === "left" || undefined}
              aria-keyshortcuts="F ArrowLeft"
              onClick={() => answer(false)}
            >
              <CrossIcon className="qg-icon" />
              False
            </button>
            <button
              type="button"
              className="qg-btn qg-btn--secondary tf-answer"
              data-lean={lean === "right" || undefined}
              aria-keyshortcuts="T ArrowRight"
              onClick={() => answer(true)}
            >
              <CheckIcon className="qg-icon" />
              True
            </button>
          </div>
        )}
      </div>

      {paused && !pendingMiss ? (
        <div className="qg-scrim qg-paused" role="dialog" aria-modal="true" aria-label="Paused">
          <div className="qg-paper qg-paused__card">
            <h2 className="qg-paused__title">Paused</h2>
            <button type="button" className="qg-btn qg-btn--primary" autoFocus onClick={() => setPaused(false)}>
              Resume
            </button>
          </div>
        </div>
      ) : null}

      {pendingMiss ? (() => {
        const s = pendingMiss.statement;
        const source = s.isTrue ? null : deck.cards.find((c) => c.definition === s.shownDefinition) ?? null;
        return (
          <MissSheet
            title={s.isTrue ? "It was True" : "It was False"}
            note={source
              ? <>That definition is from your <b>{source.term}</b> card.</>
              : <>This is the definition on your <b>{s.card.term}</b> card.</>}
            plainLabels
            answerLabel={s.isTrue ? "True" : "False"}
            pickLabel={pendingMiss.choice ? "True" : "False"}
            answerCard={s.card}
            pickCard={source}
            onExplainMore={requestExplain}
            onContinue={handleMissContinue}
          />
        );
      })() : null}
    </div>
  );
}
