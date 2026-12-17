"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { closeGame, hapticFeedback, postResult, requestExplain, requestQuiz } from "@/lib/games/bridge";
import { initAudio, playMatch, playMiss, playTap } from "@/lib/games/sound";
import type { Flashcard, QuizRunResult, StudyDeck } from "@/lib/games/types";
import EmptyState from "@/components/games/ui/EmptyState";
import GameBar from "@/components/games/ui/GameBar";
import MissSheet from "@/components/games/ui/MissSheet";
import Results from "@/components/games/ui/Results";
import { CheckIcon } from "@/components/games/ui/Icons";
import { needsHyphens, useReducedMotion } from "@/components/games/ui/useGameEnv";

/** A gate takes this long to fly from the horizon to the plane (game clock; pauses freeze it). */
const GATE_TRAVEL_MS = 6000;
/** How long a right answer shows its check before the next gate. */
const HIT_HOLD_MS = 450;
const MAX_CARDS = 10;
const MIN_CARDS = 4;
/** Space kept under the gate for the plane, in px. */
const PLANE_ZONE = 152;

type Lane = 0 | 1 | 2;

type LaneOption = {
  lane: Lane;
  cardId: string;
  term: string;
  isCorrect: boolean;
};

type PendingMiss = { answer: Flashcard; pick: Flashcard };

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

export function buildGateOptions(targetCard: Flashcard, allCards: readonly Flashcard[]): LaneOption[] {
  // Distractors must not share the target's term text, or two lanes would read as correct.
  const seenTerms = new Set<string>([targetCard.term.trim().toLowerCase()]);
  const distractors: Flashcard[] = [];
  for (const c of shuffle(allCards.filter((card) => card.id !== targetCard.id))) {
    const t = c.term.trim().toLowerCase();
    if (seenTerms.has(t)) continue;
    seenTerms.add(t);
    distractors.push(c);
    if (distractors.length === 2) break;
  }
  const cards = shuffle([targetCard, ...distractors]);
  return ([0, 1, 2] as Lane[]).map((lane, idx) => {
    const c = cards[idx] ?? targetCard;
    return { lane, cardId: c.id, term: c.term, isCorrect: c.id === targetCard.id };
  });
}

type RunState = {
  cards: Flashcard[];          // the distinct cards of this run (at most 10)
  queue: Flashcard[];          // cards in play order; a missed card comes back once at the end
  index: number;
  options: LaneOption[];
  requeued: string[];
  wrongByCard: Record<string, number>;
  wrongPicks: number;
  resolved: number;            // cards finished (right, or missed twice)
  startedAt: number | null;
  finishedAt: number | null;
};

function newRun(deck: StudyDeck): RunState {
  const cards = shuffle(deck.cards).slice(0, MAX_CARDS);
  const wrongByCard: Record<string, number> = {};
  for (const c of cards) wrongByCard[c.id] = 0;
  return {
    cards,
    queue: cards,
    index: 0,
    options: cards[0] ? buildGateOptions(cards[0], deck.cards) : [],
    requeued: [],
    wrongByCard,
    wrongPicks: 0,
    resolved: 0,
    startedAt: null,
    finishedAt: null,
  };
}

export function buildQuizRunResult(run: RunState, deck: StudyDeck): QuizRunResult {
  const totalCards = run.cards.length;
  const startMs = run.startedAt ?? Date.now();
  const endMs = run.finishedAt ?? Date.now();
  const denom = totalCards + run.wrongPicks;
  const perCard = run.cards.map((c) => {
    const wp = run.wrongByCard[c.id] ?? 0;
    return { cardId: c.id, wrongPicks: wp, correctFirstTry: wp === 0 };
  });
  return {
    gameId: "quiz_run",
    noteId: deck.noteId,
    profileId: deck.profileId,
    startedAt: new Date(startMs).toISOString(),
    finishedAt: new Date(endMs).toISOString(),
    durationMs: Math.max(0, endMs - startMs),
    totalCards,
    wrongPicks: run.wrongPicks,
    accuracy: denom > 0 ? Math.round((totalCards / denom) * 100) / 100 : 1,
    perCard,
    reviewCardIds: perCard.filter((p) => p.wrongPicks >= 1).map((p) => p.cardId),
  };
}

/** The paper world: sky glow, far ridge, a paper path to the horizon with its rails, paper trees. */
function RunScene({ moving }: { moving: boolean }) {
  // Horizon at y 260 (390x844 frame), so the gate leaves the horizon right under the definition.
  return (
    <svg
      className={`qr-scene${moving ? " qr-scene--moving" : ""}`}
      viewBox="0 0 390 844"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
    >
      <ellipse cx="195" cy="248" rx="230" ry="60" fill="var(--lamp)" />
      <path d="M0 248 C 60 220, 120 226, 170 242 C 230 220, 300 214, 390 236 L390 290 L0 290 Z" fill="var(--scene-far)" />
      <path d="M0 282 C 70 256, 130 270, 190 280 C 260 260, 330 266, 390 274 L390 844 L0 844 Z" fill="var(--scene-mid)" />
      <g>
        <path d="M36 276 L50 240 L50 276 Z" fill="var(--paper)" /><path d="M50 276 L50 240 L64 276 Z" fill="var(--paper-edge)" />
        <path d="M62 278 L72 254 L72 278 Z" fill="var(--paper)" /><path d="M72 278 L72 254 L82 278 Z" fill="var(--paper-edge)" />
        <path d="M318 274 L332 236 L332 274 Z" fill="var(--paper)" /><path d="M332 274 L332 236 L346 274 Z" fill="var(--paper-edge)" />
        <path d="M344 276 L353 254 L353 276 Z" fill="var(--paper)" /><path d="M353 276 L353 254 L362 276 Z" fill="var(--paper-edge)" />
      </g>
      {/* The path widens to the full lane row: edges and rails share one vanishing point (195, 120),
          the edges reach x 10 and 380 at y 560, the rails pass through the two gaps between lane cards. */}
      <path d="M136 260 L254 260 L499 844 L-109 844 Z" fill="var(--paper)" />
      <g className="qr-rules" stroke="var(--ruled-line)" strokeWidth="1.5">
        <path d="M113 316 L277 316" /><path d="M86 380 L304 380" /><path d="M52 460 L338 460" />
        <path d="M10 560 L380 560" /><path d="M-44 690 L434 690" />
      </g>
      <path d="M136 260 L-109 844 M254 260 L499 844" stroke="var(--paper-edge)" strokeWidth="3" />
      <g className="qr-rails" stroke="var(--paper-edge)" strokeWidth="3" strokeLinecap="round">
        <path d="M175 260 L93 844" />
        <path d="M215 260 L297 844" />
      </g>
    </svg>
  );
}

function PaperPlane() {
  return (
    <svg className="qr-plane__svg" viewBox="-30 -30 60 60" aria-hidden="true">
      <ellipse cx="0" cy="40" rx="30" ry="6" fill="var(--scene-shadow)" />
      <g transform="rotate(-4)">
        <path d="M0 -26 L26 18 L0 8 L-26 18 Z" fill="var(--accent-fill)" />
        <path d="M0 -26 L0 8" stroke="var(--on-accent)" strokeOpacity="0.55" strokeWidth="1.5" />
        <path d="M0 8 L26 18 L0 12 L-26 18 Z" fill="var(--plane-shade)" />
      </g>
    </svg>
  );
}

export default function QuizRun({ deck }: { deck: StudyDeck }) {
  const tooSmall = deck.cards.length < MIN_CARDS;
  const reduced = useReducedMotion();

  const [run, setRun] = useState<RunState>(() => newRun(deck));
  const [lane, setLane] = useState<Lane>(1);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [hit, setHit] = useState<Lane | null>(null);
  const [pendingMiss, setPendingMiss] = useState<PendingMiss | null>(null);
  const [soundOn, setSoundOn] = useState(true);

  const runRef = useRef(run);
  const laneRef = useRef<Lane>(lane);
  const progressRef = useRef(0);
  const holdRef = useRef(false);   // a gate is resolving (check showing, or the miss sheet is open)
  const gateRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<HTMLSpanElement | null>(null);
  const postedRef = useRef(false);
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  // The clock runs only while playing: before the first input, while paused, and while a miss is
  // being explained, the gate does not move.
  const running = started && !paused && !finished && !pendingMiss;
  const runningRef = useRef(running);

  useLayoutEffect(() => {
    runRef.current = run;
    laneRef.current = lane;
    runningRef.current = running;
  });

  const paint = useCallback((p: number) => {
    const gate = gateRef.current;
    if (gate) {
      // The gate flies from the horizon (top of the track) down to just above the plane.
      const track = gate.parentElement;
      const travel = Math.max(0, (track?.clientHeight ?? 0) - gate.offsetHeight - PLANE_ZONE);
      if (reduced) {
        gate.style.transform = `translateY(${travel}px)`;
      } else {
        // No scaling: lane text is 15px, the floor, at every point of the flight.
        const e = Math.pow(p, 1.35);
        gate.style.transform = `translateY(${(e * travel).toFixed(1)}px)`;
      }
    }
    if (timerRef.current) timerRef.current.style.transform = `scaleX(${(1 - p).toFixed(3)})`;
  }, [reduced]);

  const advance = useCallback(() => {
    setHit(null);
    progressRef.current = 0;
    holdRef.current = false;
    paint(0);
    setRun((prev) => {
      const nextIndex = prev.index + 1;
      if (nextIndex >= prev.queue.length) {
        setFinished(true);
        return { ...prev, finishedAt: Date.now() };
      }
      return { ...prev, index: nextIndex, options: buildGateOptions(prev.queue[nextIndex]!, deck.cards) };
    });
  }, [deck.cards, paint]);

  const resolveGate = useCallback(() => {
    holdRef.current = true;
    const r = runRef.current;
    const chosen = r.options[laneRef.current];
    const card = r.queue[r.index];
    if (!chosen || !card) return;
    if (chosen.isCorrect) {
      hapticFeedback("success");
      playMatch(soundOn);
      setHit(laneRef.current);
      setRun((prev) => ({ ...prev, resolved: prev.resolved + 1 }));
      window.setTimeout(advance, reduced ? 250 : HIT_HOLD_MS);
      return;
    }
    hapticFeedback("warning");
    playMiss(soundOn);
    const pick = deck.cards.find((c) => c.id === chosen.cardId) ?? null;
    setRun((prev) => {
      const again = prev.requeued.includes(card.id);
      return {
        ...prev,
        wrongPicks: prev.wrongPicks + 1,
        wrongByCard: { ...prev.wrongByCard, [card.id]: (prev.wrongByCard[card.id] ?? 0) + 1 },
        // Back once at the end of the run; a second miss on it counts it as done.
        queue: again ? prev.queue : [...prev.queue, card],
        requeued: again ? prev.requeued : [...prev.requeued, card.id],
        resolved: again ? prev.resolved + 1 : prev.resolved,
      };
    });
    if (pick) setPendingMiss({ answer: card, pick });
    else advance();
  }, [advance, deck.cards, reduced, soundOn]);

  // Game clock: time-based, so the gate takes the same 6s on every device.
  useEffect(() => {
    if (tooSmall || finished) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(64, now - last);
      last = now;
      if (runningRef.current && !holdRef.current) {
        progressRef.current = Math.min(1, progressRef.current + dt / GATE_TRAVEL_MS);
        paint(progressRef.current);
        if (progressRef.current >= 1) resolveGate();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [finished, paint, resolveGate, tooSmall]);

  useEffect(() => {
    paint(progressRef.current);
    const onResize = () => paint(progressRef.current);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [paint, run.index]);

  const moveTo = useCallback((next: Lane) => {
    if (finished || pendingMiss) return;
    initAudio();
    if (!started) {
      setStarted(true);
      setRun((prev) => ({ ...prev, startedAt: prev.startedAt ?? Date.now() }));
    }
    if (paused) return;
    if (next !== laneRef.current) {
      laneRef.current = next;
      setLane(next);
      hapticFeedback("light");
      playTap(soundOn);
    }
  }, [finished, pendingMiss, paused, soundOn, started]);

  // Keyboard: left and right arrows (or A and D) change lanes; space pauses.
  useEffect(() => {
    if (tooSmall || finished) return;
    const onKey = (e: KeyboardEvent) => {
      if (pendingMiss) return;
      const target = e.target as HTMLElement | null;
      if (e.key === "ArrowLeft" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        moveTo(Math.max(0, laneRef.current - 1) as Lane);
      } else if (e.key === "ArrowRight" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        moveTo(Math.min(2, laneRef.current + 1) as Lane);
      } else if (started && ((e.key === " " && target?.tagName !== "BUTTON") || e.key === "p" || e.key === "P")) {
        e.preventDefault();
        setPaused((v) => !v);
      } else if (e.key === "Escape" && paused) {
        e.preventDefault();
        setPaused(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finished, moveTo, pendingMiss, paused, started, tooSmall]);

  const restart = () => {
    initAudio();
    hapticFeedback("light");
    playTap(soundOn);
    postedRef.current = false;
    progressRef.current = 0;
    holdRef.current = false;
    laneRef.current = 1;
    setRun(newRun(deck));
    setLane(1);
    setStarted(false);
    setPaused(false);
    setFinished(false);
    setHit(null);
    setPendingMiss(null);
  };

  if (tooSmall) return <EmptyState minCards={MIN_CARDS} onDone={closeGame} />;

  if (finished) {
    const result = buildQuizRunResult(run, deck);
    const sendOnce = () => {
      if (postedRef.current) return;
      postedRef.current = true;
      postResult(result);
    };
    return (
      <Results
        firstTry={result.perCard.filter((p) => p.correctFirstTry).length}
        total={result.totalCards}
        anyMiss={result.wrongPicks > 0}
        reviewCards={run.cards.filter((c) => result.reviewCardIds.includes(c.id))}
        onQuiz={(ids) => { hapticFeedback("light"); sendOnce(); requestQuiz(ids); }}
        onPlayAgain={restart}
        onDone={() => { hapticFeedback("light"); sendOnce(); closeGame(); }}
      />
    );
  }

  const card = run.queue[run.index];
  const total = run.cards.length;
  const position = `Card ${Math.min(run.resolved + 1, total)} of ${total}`;

  return (
    <div className="qg-root qg-root--scene qr" lang="en">
      <RunScene moving={running && !reduced} />
      <div className="qg-stage qr-stage" inert={pendingMiss || paused ? true : undefined}>
        <GameBar
          title="Quiz Run"
          position={position}
          progress={total > 0 ? run.resolved / total : 0}
          soundOn={soundOn}
          onToggleSound={() => setSoundOn((v) => !v)}
          onClose={closeGame}
          paused={paused}
          onTogglePause={started ? () => setPaused((v) => !v) : undefined}
        />

        <div className="qg-paper qr-prompt" aria-live="polite">
          <span className="qg-paper__rule" aria-hidden="true" />
          <p className="qr-prompt__label">Fly through the term that means</p>
          <p className="qr-prompt__def">{card?.definition}</p>
        </div>

        <div
          className="qr-track"
          onTouchStart={(e) => {
            const t = e.touches[0];
            if (t) touchRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            const s = touchRef.current;
            const t = e.changedTouches[0];
            touchRef.current = null;
            if (!s || !t) return;
            const dx = t.clientX - s.x;
            if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(t.clientY - s.y)) {
              moveTo((dx < 0 ? Math.max(0, lane - 1) : Math.min(2, lane + 1)) as Lane);
            }
          }}
        >
          <div className="qr-gate" data-started={started || undefined} ref={gateRef} role="group" aria-label="Lanes">
            {run.options.map((opt) => {
              const here = opt.lane === lane;
              const isHit = hit === opt.lane;
              return (
                <button
                  key={`${run.index}-${opt.lane}`}
                  type="button"
                  className="qg-paper qr-lane"
                  data-here={here || undefined}
                  data-hit={isHit || undefined}
                  aria-pressed={here}
                  aria-label={`${opt.term}${here ? ", your lane" : ""}`}
                  onClick={() => moveTo(opt.lane)}
                >
                  <span className={needsHyphens(opt.term) ? "qg-hyphen" : undefined}>{opt.term}</span>
                  {isHit ? (
                    <span className="qr-badge" aria-hidden="true"><CheckIcon /></span>
                  ) : null}
                </button>
              );
            })}
          </div>
          {reduced ? (
            <div className="qr-timer" aria-hidden="true"><span ref={timerRef} /></div>
          ) : null}

          <div className="qr-plane" data-lane={lane} aria-hidden="true">
            <PaperPlane />
          </div>

          {!started ? (
            <p className="qr-hint">Tap a card to fly into its lane</p>
          ) : null}
        </div>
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

      {pendingMiss ? (
        <MissSheet
          answerLabel={pendingMiss.answer.term}
          pickLabel={pendingMiss.pick.term}
          answerCard={pendingMiss.answer}
          pickCard={pendingMiss.pick}
          onExplainMore={requestExplain}
          onContinue={() => {
            setPendingMiss(null);
            advance();
          }}
        />
      ) : null}
    </div>
  );
}
