"use client";

import React, { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { closeGame, hapticFeedback, postResult, requestExplain, requestQuiz } from "@/lib/games/bridge";
import { initAudio, playMatch, playMiss, playTap } from "@/lib/games/sound";
import type { Flashcard, MatchRushResult, StudyDeck } from "@/lib/games/types";
import { cardFrontText } from "@/components/games/MemoryFlip";
import EmptyState from "@/components/games/ui/EmptyState";
import GameBar from "@/components/games/ui/GameBar";
import { CheckIcon, CrossIcon } from "@/components/games/ui/Icons";
import MissSheet from "@/components/games/ui/MissSheet";
import Results from "@/components/games/ui/Results";
import Scene from "@/components/games/ui/Scene";
import { needsHyphens } from "@/components/games/ui/useGameEnv";

export type RoundBoard = {
  cards: Flashcard[];
  terms: Flashcard[];
  definitions: Flashcard[];
};

export type Selection = {
  side: "term" | "definition";
  cardId: string;
};

export type MismatchedPair = {
  termId: string;
  definitionId: string;
};

export type MatchRushState = {
  deck: StudyDeck;
  status: "empty" | "playing" | "finished";
  rounds: RoundBoard[];
  roundIndex: number;
  selected: Selection | null;
  clearedIds: string[];
  mismatchedPair: MismatchedPair | null;
  misses: number;
  cardMisses: Record<string, number>;
  startedAt: number | null;
  finishedAt: number | null;
  elapsedMs: number;
  roundNoticeVisible: boolean;
};

export type MatchRushAction =
  | { type: "start"; now: number }
  | { type: "select"; side: "term" | "definition"; cardId: string; now: number }
  | { type: "resolve" }
  | { type: "nextRound" }
  | { type: "reset"; deck: StudyDeck }
  | { type: "finish"; now: number };

export function shuffleArray<T>(
  items: readonly T[],
  rng: () => number = Math.random
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const temp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = temp;
  }
  return copy;
}

export function createRoundBoard(
  cards: Flashcard[],
  rng: () => number = Math.random
): RoundBoard {
  const terms = shuffleArray(cards, rng);
  let definitions = shuffleArray(cards, rng);

  if (
    cards.length > 1 &&
    terms.every((card, index) => card.id === definitions[index]?.id)
  ) {
    const first = definitions[0]!;
    definitions = [...definitions.slice(1), first];
  }

  return {
    cards,
    terms,
    definitions,
  };
}

export function buildRounds(
  cards: readonly Flashcard[],
  rng: () => number = Math.random
): RoundBoard[] {
  if (cards.length < 4) {
    return [];
  }

  const shuffled = shuffleArray(cards, rng);
  const rounds: RoundBoard[] = [];
  let offset = 0;

  while (rounds.length < 3 && shuffled.length - offset >= 4) {
    const count = Math.min(6, shuffled.length - offset);
    const slice = shuffled.slice(offset, offset + count);
    rounds.push(createRoundBoard(slice, rng));
    offset += count;
  }

  return rounds;
}

export function truncateDefinition(text: string): string {
  if (text.length <= 90) {
    return text;
  }
  return `${text.slice(0, 90).trimEnd()}…`;
}

export function formatTimer(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.floor(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export function buildMatchRushResult(state: MatchRushState): MatchRushResult {
  const usedCards = state.rounds.flatMap((round) => round.cards);
  const totalPairs = usedCards.length;
  const misses = state.misses;
  const startedAtMs = state.startedAt ?? Date.now();
  const finishedAtMs =
    state.finishedAt ?? Math.max(startedAtMs, startedAtMs + state.elapsedMs);
  const durationMs = Math.max(0, finishedAtMs - startedAtMs);
  const denominator = totalPairs + misses;
  const accuracy =
    denominator > 0 ? Math.round((totalPairs / denominator) * 100) / 100 : 1;

  const perCard = usedCards.map((card) => {
    const cardMissCount = state.cardMisses[card.id] ?? 0;
    return {
      cardId: card.id,
      misses: cardMissCount,
      matchedCleanly: cardMissCount === 0,
    };
  });

  const reviewCardIds = perCard
    .filter((item) => item.misses >= 2)
    .map((item) => item.cardId);

  return {
    gameId: "match_rush",
    noteId: state.deck.noteId,
    profileId: state.deck.profileId,
    startedAt: new Date(startedAtMs).toISOString(),
    finishedAt: new Date(finishedAtMs).toISOString(),
    durationMs,
    totalPairs,
    misses,
    accuracy,
    perCard,
    reviewCardIds,
  };
}

export function createInitialState(
  deck: StudyDeck,
  rng: () => number = Math.random
): MatchRushState {
  if (deck.cards.length < 4) {
    return {
      deck,
      status: "empty",
      rounds: [],
      roundIndex: 0,
      selected: null,
      clearedIds: [],
      mismatchedPair: null,
      misses: 0,
      cardMisses: {},
      startedAt: null,
      finishedAt: null,
      elapsedMs: 0,
      roundNoticeVisible: false,
    };
  }

  const rounds = buildRounds(deck.cards, rng);
  const initialMisses: Record<string, number> = {};
  for (const round of rounds) {
    for (const card of round.cards) {
      initialMisses[card.id] = 0;
    }
  }

  return {
    deck,
    status: "playing",
    rounds,
    roundIndex: 0,
    selected: null,
    clearedIds: [],
    mismatchedPair: null,
    misses: 0,
    cardMisses: initialMisses,
    startedAt: null,
    finishedAt: null,
    elapsedMs: 0,
    roundNoticeVisible: false,
  };
}

export function matchRushReducer(
  state: MatchRushState,
  action: MatchRushAction
): MatchRushState {
  switch (action.type) {
    case "start": {
      if (state.status !== "playing") return state;
      if (state.startedAt === null) {
        return {
          ...state,
          startedAt: action.now,
          elapsedMs: 0,
        };
      }
      return {
        ...state,
        elapsedMs: Math.max(0, action.now - state.startedAt),
      };
    }

    case "select": {
      if (state.status !== "playing") return state;
      if (state.mismatchedPair !== null) return state;
      if (state.clearedIds.includes(action.cardId)) return state;

      const startedAt = state.startedAt ?? action.now;
      const elapsedMs = Math.max(0, action.now - startedAt);

      if (state.selected === null || state.selected.side === action.side) {
        return {
          ...state,
          startedAt,
          elapsedMs,
          selected: {
            side: action.side,
            cardId: action.cardId,
          },
        };
      }

      const termId =
        action.side === "term" ? action.cardId : state.selected.cardId;
      const definitionId =
        action.side === "definition" ? action.cardId : state.selected.cardId;

      if (termId === definitionId) {
        return {
          ...state,
          startedAt,
          elapsedMs,
          selected: null,
          clearedIds: [...state.clearedIds, termId],
        };
      }

      return {
        ...state,
        startedAt,
        elapsedMs,
        selected: null,
        mismatchedPair: { termId, definitionId },
        misses: state.misses + 1,
        cardMisses: {
          ...state.cardMisses,
          [termId]: (state.cardMisses[termId] ?? 0) + 1,
          [definitionId]: (state.cardMisses[definitionId] ?? 0) + 1,
        },
      };
    }

    case "resolve": {
      if (state.mismatchedPair === null && !state.roundNoticeVisible) {
        return state;
      }
      return {
        ...state,
        mismatchedPair: null,
        roundNoticeVisible: false,
      };
    }

    case "nextRound": {
      if (state.status !== "playing") return state;
      const nextIndex = state.roundIndex + 1;
      if (nextIndex >= state.rounds.length) {
        return state;
      }
      return {
        ...state,
        roundIndex: nextIndex,
        selected: null,
        clearedIds: [],
        mismatchedPair: null,
        roundNoticeVisible: true,
      };
    }

    case "finish": {
      if (state.status !== "playing") return state;
      const startedAt = state.startedAt ?? action.now;
      const finishedAt = Math.max(startedAt, action.now);
      return {
        ...state,
        status: "finished",
        startedAt,
        finishedAt,
        elapsedMs: Math.max(0, finishedAt - startedAt),
        selected: null,
        mismatchedPair: null,
        roundNoticeVisible: false,
      };
    }

    case "reset": {
      return createInitialState(action.deck);
    }

    default:
      return state;
  }
}

/** Definition slips hold three lines in the wider right column. */
export const SLIP_MAX = 68;
const PHRASE_BREAKS = [",", ";", " and ", " that ", " which ", " where ", " by ", " using ", " via ", " to ", " in order "];

const WEAK_END = new Set(["the", "of", "and", "a", "an", "to", "for", "that", "in", "by", "or", "with", "most", "into", "is", "are", "where", "which", "its", "from", "on", "at", "as"]);

/**
 * Slip text: the definition's first complete phrase, so the slip reads as a written label, not a
 * cut-off line. Ends at the first phrase break past 28 characters (list commas and an Oxford
 * ", and" do not count); with no break in reach, ends at the last strong word that fits. No ellipsis.
 */
export function slipText(definition: string): string {
  const t = definition.trim().replace(/\s+/g, " ");
  const first = t.match(/^.+?[.!?](?=\s|$)/)?.[0] ?? t;
  const sentence = first.replace(/[.!?]$/, "");
  if (sentence.length <= SLIP_MAX) return sentence;
  const cuts: number[] = [];
  for (const b of PHRASE_BREAKS) {
    for (let i = sentence.indexOf(b, 28); i !== -1 && i <= SLIP_MAX; i = sentence.indexOf(b, i + 1)) {
      const after = sentence.slice(i + 1, i + 26);
      const before = sentence.slice(Math.max(0, i - 2), i);
      if (b === "," && /,| and /.test(after)) continue;   // a comma inside a list
      if (b === " and " && before.endsWith(",")) continue; // the Oxford ", and"
      cuts.push(i);
    }
  }
  if (cuts.length > 0) return sentence.slice(0, Math.min(...cuts)).replace(/[\s,;:]+$/, "");
  const words = sentence.slice(0, SLIP_MAX + 1).split(" ");
  words.pop();
  while (words.length > 3 && WEAK_END.has(words[words.length - 1]!.toLowerCase())) words.pop();
  return words.join(" ").replace(/[\s,;:]+$/, "");
}

// Small fixed tilts so the slips read as paper laid by hand, not a table of cells.
const TILTS = [-0.5, 0.4, -0.3, 0.5, -0.4, 0.3];

type PendingMiss = { answerId: string; pickId: string };

/** One line under the bar: what to do next, or what just happened. */
function promptFor(
  state: MatchRushState,
  lastMatchedTerm: string | null,
  cardById: (id: string) => Flashcard | undefined
): React.ReactNode {
  const total = state.rounds.length;
  if (state.selected) {
    const card = cardById(state.selected.cardId);
    return state.selected.side === "term"
      ? <>Now tap what <strong className="mr-prompt__term">{card?.term ?? "it"}</strong> means.</>
      : "Now tap the term this defines.";
  }
  if (state.clearedIds.length === 0 && state.roundIndex > 0) {
    return `Round ${state.roundIndex + 1} of ${total}. New cards on the table.`;
  }
  if (lastMatchedTerm) return `Matched ${lastMatchedTerm}. Pick the next pair.`;
  return "Tap a term, then the definition it matches.";
}

export default function MatchRush({ deck }: { deck: StudyDeck }) {
  const [state, dispatch] = useReducer(matchRushReducer, deck, createInitialState);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [justMatchedId, setJustMatchedId] = useState<string | null>(null);
  const [lastMatchedTerm, setLastMatchedTerm] = useState<string | null>(null);
  const [pendingMiss, setPendingMiss] = useState<PendingMiss | null>(null);
  const postedRef = useRef(false);
  const selectedRef = useRef<Selection | null>(null);
  // Which side the player committed to first decides which card is "the answer" on the sheet.
  const firstSideRef = useRef<"term" | "definition">("term");
  const [firstSide, setFirstSide] = useState<"term" | "definition">("term");

  useLayoutEffect(() => {
    selectedRef.current = state.selected;
  }, [state.selected]);

  const allCards = state.rounds.flatMap((r) => r.cards);
  const cardById = (id: string) => allCards.find((c) => c.id === id);

  // A wrong pair shows its x for 700ms, then the miss sheet explains it.
  useEffect(() => {
    const mm = state.mismatchedPair;
    if (!mm) return;
    const timer = window.setTimeout(() => {
      dispatch({ type: "resolve" });
      setPendingMiss(firstSideRef.current === "definition"
        ? { answerId: mm.definitionId, pickId: mm.termId }
        : { answerId: mm.termId, pickId: mm.definitionId });
    }, 700);
    return () => window.clearTimeout(timer);
  }, [state.mismatchedPair]);

  // A right pair shows its check for 450ms, then dims into the table.
  useEffect(() => {
    if (!justMatchedId) return;
    const timer = window.setTimeout(() => setJustMatchedId(null), 450);
    return () => window.clearTimeout(timer);
  }, [justMatchedId]);

  useEffect(() => {
    if (!state.roundNoticeVisible) return;
    dispatch({ type: "resolve" });
  }, [state.roundNoticeVisible, state.roundIndex]);

  const currentRound = state.rounds[state.roundIndex];
  useEffect(() => {
    if (state.status !== "playing" || !currentRound || justMatchedId) return;
    if (currentRound.cards.length > 0 && state.clearedIds.length === currentRound.cards.length) {
      const timer = window.setTimeout(() => {
        if (state.roundIndex + 1 < state.rounds.length) dispatch({ type: "nextRound" });
        else dispatch({ type: "finish", now: Date.now() });
      }, 250);
      return () => window.clearTimeout(timer);
    }
  }, [state.status, state.clearedIds.length, state.roundIndex, state.rounds.length, currentRound, justMatchedId]);

  const handleTap = (side: "term" | "definition", cardId: string) => {
    if (state.status !== "playing" || pendingMiss || state.mismatchedPair || justMatchedId) return;
    if (state.clearedIds.includes(cardId)) return;
    initAudio();
    const now = Date.now();
    if (state.startedAt === null) dispatch({ type: "start", now });
    const sel = selectedRef.current;
    if (sel && sel.side === side && sel.cardId === cardId) return;
    if (sel === null || sel.side === side) {
      hapticFeedback("light");
      playTap(soundEnabled);
    } else if (sel.cardId === cardId) {
      hapticFeedback("success");
      playMatch(soundEnabled);
      setJustMatchedId(cardId);
      setLastMatchedTerm(cardById(cardId)?.term ?? null);
    } else {
      hapticFeedback("warning");
      playMiss(soundEnabled);
      firstSideRef.current = sel.side;
      setFirstSide(sel.side);
    }
    dispatch({ type: "select", side, cardId, now });
  };
  if (state.status === "empty") {
    return <EmptyState minCards={4} onDone={closeGame} />;
  }

  if (state.status === "finished") {
    const result = buildMatchRushResult(state);
    const sendResultOnce = () => {
      if (postedRef.current) return;
      postedRef.current = true;
      postResult(result);
    };
    const reviewCards = allCards.filter((c) => result.reviewCardIds.includes(c.id));
    return (
      <Results
        firstTry={result.perCard.filter((c) => c.matchedCleanly).length}
        total={result.totalPairs}
        anyMiss={result.misses > 0}
        reviewCards={reviewCards}
        onQuiz={(cardIds) => {
          hapticFeedback("light");
          sendResultOnce();
          requestQuiz(cardIds);
        }}
        onPlayAgain={() => {
          initAudio();
          hapticFeedback("light");
          playTap(soundEnabled);
          postedRef.current = false;
          setPendingMiss(null);
          setJustMatchedId(null);
          setLastMatchedTerm(null);
          dispatch({ type: "reset", deck });
        }}
        onDone={() => {
          hapticFeedback("light");
          sendResultOnce();
          closeGame();
        }}
      />
    );
  }

  const totalPairs = allCards.length;
  const done = state.rounds.slice(0, state.roundIndex).reduce((n, r) => n + r.cards.length, 0)
    + state.clearedIds.filter((id) => id !== justMatchedId).length;
  const matchedOnBoard = state.clearedIds.length;

  const tileState = (side: "term" | "definition", id: string): "idle" | "up" | "hit" | "miss" | "matched" => {
    if (justMatchedId === id) return "hit";
    if (state.clearedIds.includes(id)) return "matched";
    const mm = state.mismatchedPair;
    if (mm && (side === "term" ? mm.termId : mm.definitionId) === id) return "miss";
    if (state.selected?.side === side && state.selected.cardId === id) return "up";
    return "idle";
  };

  const renderTile = (side: "term" | "definition", card: Flashcard, row: number) => {
    const st = tileState(side, card.id);
    // The x goes on the piece the player just tapped, the second of the pair.
    const showMiss = st === "miss" && firstSide !== side;
    const text = side === "term" ? card.term : slipText(card.definition);
    const label = `${side === "term" ? card.term : card.definition}${st === "matched" ? ", matched" : ""}`;
    return (
      <button
        key={`${side}-${card.id}`}
        type="button"
        className={`qg-paper mr-tile mr-tile--${side === "term" ? "term" : "def"}`}
        data-state={showMiss || st !== "miss" ? st : "up"}
        style={{ ["--tilt" as string]: `${TILTS[(row + (side === "term" ? 0 : 3)) % TILTS.length]}deg` }}
        aria-label={label}
        aria-pressed={st === "up"}
        aria-disabled={st === "matched" || undefined}
        onClick={() => handleTap(side, card.id)}
        lang="en"
      >
        <span className={side === "term" ? `mr-tile__term${needsHyphens(text) ? " qg-hyphen" : ""}` : "mr-tile__def"}>{text}</span>
        {st === "hit" ? <span className="mf-badge mf-badge--hit" aria-hidden="true"><CheckIcon /></span> : null}
        {showMiss ? <span className="mf-badge mf-badge--miss" aria-hidden="true"><CrossIcon /></span> : null}
      </button>
    );
  };

  return (
    <div className="qg-root qg-root--scene" lang="en">
      <Scene />
      <div className="qg-stage" inert={pendingMiss ? true : undefined}>
        <GameBar
          title="Match Rush"
          position={`${done} of ${totalPairs} pairs`}
          progress={totalPairs > 0 ? done / totalPairs : 0}
          soundOn={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          onClose={closeGame}
        />

        <div className="mf-prompt-row">
          <div className="qg-paper mf-prompt" aria-live="polite">
            <span className="qg-paper__rule" aria-hidden="true" />
            <span>{promptFor(state, lastMatchedTerm, cardById)}</span>
          </div>
        </div>

        {currentRound ? (
          <div
            className="mr-board"
            key={`round-${state.roundIndex}`}
            role="group"
            aria-label={`Round ${state.roundIndex + 1} of ${state.rounds.length}, ${matchedOnBoard} of ${currentRound.cards.length} matched`}
            style={{ ["--rows" as string]: String(currentRound.cards.length) }}
          >
            {/* One grid row per pair of slips, so a term card and the slip beside it share a height. */}
            {currentRound.terms.map((c, i) => [
              renderTile("term", c, i),
              renderTile("definition", currentRound.definitions[i]!, i),
            ])}
          </div>
        ) : null}
      </div>

      {pendingMiss ? (() => {
        const answer = cardById(pendingMiss.answerId)!;
        const pick = cardById(pendingMiss.pickId)!;
        return (
          <MissSheet
            answerLabel={answer.term}
            pickLabel={pick.term}
            answerCard={answer}
            pickCard={pick}
            onExplainMore={requestExplain}
            onContinue={() => setPendingMiss(null)}
          />
        );
      })() : null}
    </div>
  );
}
