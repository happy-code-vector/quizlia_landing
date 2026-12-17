"use client";

import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";
import { closeGame, hapticFeedback, postResult, requestExplain, requestQuiz } from "@/lib/games/bridge";
import { initAudio, playMatch, playMiss, playTap } from "@/lib/games/sound";
import type { Flashcard, MemoryFlipResult, StudyDeck } from "@/lib/games/types";
import EmptyState from "@/components/games/ui/EmptyState";
import GameBar from "@/components/games/ui/GameBar";
import { CheckIcon, CrossIcon } from "@/components/games/ui/Icons";
import MissSheet from "@/components/games/ui/MissSheet";
import Results from "@/components/games/ui/Results";
import Scene from "@/components/games/ui/Scene";
import { needsHyphens } from "@/components/games/ui/useGameEnv";

type MemoryTile = {
  tileId: string;
  cardId: string;
  kind: "term" | "definition";
  text: string;
};

type MemoryFlipState = {
  deck: StudyDeck;
  status: "empty" | "playing" | "finished";
  cards: Flashcard[];
  tiles: MemoryTile[];
  flippedTileIds: string[];
  matchedCardIds: string[];
  justMatchedCardId: string | null;
  mismatchedTileIds: string[];
  flips: number;
  misses: number;
  cardFlips: Record<string, number>;
  cardMisses: Record<string, number>;
  startedAt: number | null;
  finishedAt: number | null;
  elapsedMs: number;
};

type MemoryAction =
  | { type: "start"; now: number }
  | { type: "flip"; tileId: string; now: number }
  | { type: "resolve" }
  | { type: "clearJustMatched" }
  | { type: "finish"; now: number }
  | { type: "reset"; deck: StudyDeck };

function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

/**
 * Card-front text for a definition: the first clause, so a 3-column card holds it in 3 to 4
 * lines without breaking words. Full definitions appear on the miss sheet and results.
 */
export function cardFrontText(text: string, max = 46): string {
  const t = text.trim().replace(/\s+/g, " ").replace(/\.$/, "");
  if (t.length <= max) return t;
  const weak = new Set(["the", "of", "and", "a", "an", "to", "for", "that", "in", "by", "or", "with", "most", "into", "is", "are", "where", "which", "its"]);
  const words = t.slice(0, max + 1).split(" ");
  if (t.length > max) words.pop(); // drop the word cut by the limit
  // Prefer ending at a comma when it leaves a clause of useful length.
  const joined = words.join(" ");
  const comma = joined.lastIndexOf(",");
  let out = comma >= 28 ? joined.slice(0, comma) : joined;
  const parts = out.split(" ");
  while (parts.length > 3 && weak.has(parts[parts.length - 1]!.toLowerCase())) parts.pop();
  out = parts.join(" ").replace(/[\s,;:.-]+$/, "");
  return `${out}…`;
}

function createMemoryInitialState(deck: StudyDeck): MemoryFlipState {
  if (deck.cards.length < 4) {
    return {
      deck,
      status: "empty",
      cards: [],
      tiles: [],
      flippedTileIds: [],
      matchedCardIds: [],
      justMatchedCardId: null,
      mismatchedTileIds: [],
      flips: 0,
      misses: 0,
      cardFlips: {},
      cardMisses: {},
      startedAt: null,
      finishedAt: null,
      elapsedMs: 0,
    };
  }

  const selectedCards = shuffle(deck.cards).slice(0, 6); // 6 pairs: 8 cannot fit 390x844 at the 15px type floor
  const rawTiles: MemoryTile[] = [];
  const cardFlips: Record<string, number> = {};
  const cardMisses: Record<string, number> = {};

  for (const card of selectedCards) {
    cardFlips[card.id] = 0;
    cardMisses[card.id] = 0;
    rawTiles.push({
      tileId: `term-${card.id}`,
      cardId: card.id,
      kind: "term",
      text: card.term,
    });
    rawTiles.push({
      tileId: `def-${card.id}`,
      cardId: card.id,
      kind: "definition",
      text: cardFrontText(card.definition),
    });
  }

  return {
    deck,
    status: "playing",
    cards: selectedCards,
    tiles: shuffle(rawTiles),
    flippedTileIds: [],
    matchedCardIds: [],
    justMatchedCardId: null,
    mismatchedTileIds: [],
    flips: 0,
    misses: 0,
    cardFlips,
    cardMisses,
    startedAt: null,
    finishedAt: null,
    elapsedMs: 0,
  };
}

function memoryFlipReducer(
  state: MemoryFlipState,
  action: MemoryAction
): MemoryFlipState {
  switch (action.type) {
    case "start": {
      if (state.status !== "playing") return state;
      if (state.startedAt === null) {
        return { ...state, startedAt: action.now, elapsedMs: 0 };
      }
      return {
        ...state,
        elapsedMs: Math.max(0, action.now - state.startedAt),
      };
    }

    case "flip": {
      if (state.status !== "playing") return state;
      if (state.flippedTileIds.length >= 2) return state;
      if (state.flippedTileIds.includes(action.tileId)) return state;

      const tile = state.tiles.find((t) => t.tileId === action.tileId);
      if (!tile || state.matchedCardIds.includes(tile.cardId)) return state;

      const startedAt = state.startedAt ?? action.now;
      const nextFlipped = [...state.flippedTileIds, action.tileId];

      // An attempt is one two-card reveal (spec). flips and cardFlips count attempts,
      // and an attempt counts once for each card it touched.
      if (nextFlipped.length === 2) {
        const firstTile = state.tiles.find((t) => t.tileId === nextFlipped[0]);
        const isMismatch = firstTile ? firstTile.cardId !== tile.cardId : false;
        const nextCardFlips = { ...state.cardFlips };
        const touched = new Set<string>([tile.cardId]);
        if (firstTile) touched.add(firstTile.cardId);
        for (const id of touched) nextCardFlips[id] = (nextCardFlips[id] ?? 0) + 1;
        return {
          ...state,
          startedAt,
          elapsedMs: Math.max(0, action.now - startedAt),
          flippedTileIds: nextFlipped,
          mismatchedTileIds: isMismatch ? nextFlipped : [],
          flips: state.flips + 1,
          cardFlips: nextCardFlips,
        };
      }

      return {
        ...state,
        startedAt,
        elapsedMs: Math.max(0, action.now - startedAt),
        flippedTileIds: nextFlipped,
        mismatchedTileIds: [],
      };
    }

    case "resolve": {
      if (state.flippedTileIds.length !== 2) return state;
      const [firstId, secondId] = state.flippedTileIds;
      const firstTile = state.tiles.find((t) => t.tileId === firstId);
      const secondTile = state.tiles.find((t) => t.tileId === secondId);
      if (!firstTile || !secondTile) {
        return { ...state, flippedTileIds: [], mismatchedTileIds: [] };
      }

      if (firstTile.cardId === secondTile.cardId) {
        return {
          ...state,
          flippedTileIds: [],
          mismatchedTileIds: [],
          matchedCardIds: [...state.matchedCardIds, firstTile.cardId],
          justMatchedCardId: firstTile.cardId,
        };
      }

      return {
        ...state,
        flippedTileIds: [],
        mismatchedTileIds: [],
        misses: state.misses + 1,
        cardMisses: {
          ...state.cardMisses,
          [firstTile.cardId]: (state.cardMisses[firstTile.cardId] ?? 0) + 1,
          [secondTile.cardId]: (state.cardMisses[secondTile.cardId] ?? 0) + 1,
        },
      };
    }

    case "clearJustMatched": {
      return {
        ...state,
        justMatchedCardId: null,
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
      };
    }

    case "reset":
      return createMemoryInitialState(action.deck);

    default:
      return state;
  }
}

function buildMemoryResult(state: MemoryFlipState): MemoryFlipResult {
  const totalPairs = state.cards.length;
  const startedAtMs = state.startedAt ?? Date.now();
  const finishedAtMs = state.finishedAt ?? startedAtMs + state.elapsedMs;
  const durationMs = Math.max(0, finishedAtMs - startedAtMs);
  const denom = totalPairs + state.misses;
  const accuracy = denom > 0 ? Math.round((totalPairs / denom) * 100) / 100 : 1;

  const perCard = state.cards.map((card) => {
    const misses = state.cardMisses[card.id] ?? 0;
    return {
      cardId: card.id,
      flips: state.cardFlips[card.id] ?? 0,
      misses,
      matchedCleanly: misses === 0,
    };
  });

  const reviewCardIds = perCard
    .filter((c) => c.misses >= 2)
    .map((c) => c.cardId);

  return {
    gameId: "memory_flip",
    noteId: state.deck.noteId,
    profileId: state.deck.profileId,
    startedAt: new Date(startedAtMs).toISOString(),
    finishedAt: new Date(finishedAtMs).toISOString(),
    durationMs,
    totalPairs,
    flips: state.flips,
    misses: state.misses,
    accuracy,
    perCard,
    reviewCardIds,
  };
}

/** Hyphenate only when a single word is too long for a card column; otherwise wrap at spaces. */

const TILTS = [-1.2, 0.8, -0.4, 1.1, -0.9, 0.5, 1.3, -0.6, 0.3, -1.1, 0.9, -0.3];

type PendingMiss = { first: MemoryTile; second: MemoryTile };

function promptFor(state: MemoryFlipState, lastMatchedTerm: string | null): string {
  const up = state.flippedTileIds
    .map((id) => state.tiles.find((t) => t.tileId === id))
    .filter((t): t is MemoryTile => Boolean(t));
  if (up.length === 1) {
    const tile = up[0]!;
    if (tile.kind === "term") return `Find the card that defines ${tile.text}.`;
    return "Find the term this describes.";
  }
  if (lastMatchedTerm) return `Matched ${lastMatchedTerm}. Flip two more.`;
  return "Flip two cards to find a matching term and definition.";
}

export default function MemoryFlip({ deck }: { deck: StudyDeck }) {
  const [state, dispatch] = useReducer(
    memoryFlipReducer,
    deck,
    createMemoryInitialState
  );
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pendingMiss, setPendingMiss] = useState<PendingMiss | null>(null);
  const [lastMatchedTerm, setLastMatchedTerm] = useState<string | null>(null);
  const soundEnabledRef = useRef(soundEnabled);
  const postedRef = useRef(false);

  useLayoutEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    if (state.status !== "playing" || state.startedAt === null) return;
    const interval = window.setInterval(() => {
      dispatch({ type: "start", now: Date.now() });
    }, 250);
    return () => window.clearInterval(interval);
  }, [state.status, state.startedAt]);

  useEffect(() => {
    if (state.flippedTileIds.length !== 2) return;
    const [firstId, secondId] = state.flippedTileIds;
    const firstTile = state.tiles.find((t) => t.tileId === firstId);
    const secondTile = state.tiles.find((t) => t.tileId === secondId);
    let miss: PendingMiss | null = null;
    let matchedTerm: string | null = null;
    if (firstTile && secondTile) {
      if (firstTile.cardId === secondTile.cardId) {
        hapticFeedback("success");
        playMatch(soundEnabledRef.current);
        const card = state.cards.find((c) => c.id === firstTile.cardId);
        matchedTerm = card?.term ?? null;
      } else {
        hapticFeedback("warning");
        playMiss(soundEnabledRef.current);
        // A term against a definition is a claim that they match: explain it.
        // Two terms or two definitions is a look-around, not a wrong answer.
        if (firstTile.kind !== secondTile.kind) miss = { first: firstTile, second: secondTile };
      }
    }

    const timer = window.setTimeout(() => {
      dispatch({ type: "resolve" });
      if (matchedTerm) setLastMatchedTerm(matchedTerm);
      if (miss) setPendingMiss(miss);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [state.flippedTileIds, state.tiles, state.cards]);

  useEffect(() => {
    if (!state.justMatchedCardId) return;
    const timer = window.setTimeout(() => {
      dispatch({ type: "clearJustMatched" });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [state.justMatchedCardId]);

  useEffect(() => {
    if (
      state.status === "playing" &&
      state.cards.length > 0 &&
      state.matchedCardIds.length === state.cards.length
    ) {
      dispatch({ type: "finish", now: Date.now() });
    }
  }, [state.status, state.cards.length, state.matchedCardIds.length]);

  if (state.status === "empty") {
    return <EmptyState minCards={4} onDone={closeGame} />;
  }

  if (state.status === "finished") {
    const result = buildMemoryResult(state);
    const sendResultOnce = () => {
      if (postedRef.current) return;
      postedRef.current = true;
      postResult(result);
    };
    const reviewCards = state.cards.filter((c) => result.reviewCardIds.includes(c.id));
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

  const totalPairs = state.cards.length;
  const matched = state.matchedCardIds.length;
  const firstUp = state.flippedTileIds[0];
  const secondUp = state.flippedTileIds[1];
  const pairResolved = state.flippedTileIds.length === 2;
  const pairIsMatch =
    pairResolved &&
    state.tiles.find((t) => t.tileId === firstUp)?.cardId ===
      state.tiles.find((t) => t.tileId === secondUp)?.cardId;
  const cardById = (id: string) => state.cards.find((c) => c.id === id)!;

  return (
    <div className="qg-root qg-root--scene" lang="en">
      <Scene />
      <div className="qg-stage" inert={pendingMiss ? true : undefined}>
        <GameBar
          title="Memory Flip"
          position={`${matched} of ${totalPairs} pairs`}
          progress={totalPairs > 0 ? matched / totalPairs : 0}
          soundOn={soundEnabled}
          onToggleSound={() => setSoundEnabled((v) => !v)}
          onClose={closeGame}
        />

        <div className="mf-prompt-row">
          <div className="qg-paper mf-prompt" aria-live="polite">
            <span className="qg-paper__rule" aria-hidden="true" />
            <span>{promptFor(state, lastMatchedTerm)}</span>
          </div>
        </div>

        <div className="mf-grid" role="group" aria-label="Cards">
          {state.tiles.map((tile, idx) => {
            const isUp = state.flippedTileIds.includes(tile.tileId);
            const isMatched = state.matchedCardIds.includes(tile.cardId);
            const isSecond = tile.tileId === secondUp;
            let tileState: "down" | "up" | "hit" | "miss" | "matched" = "down";
            if (isMatched) tileState = "matched";
            else if (isUp && pairResolved && pairIsMatch) tileState = "hit";
            else if (isUp && pairResolved && isSecond) tileState = "miss";
            else if (isUp) tileState = "up";

            const revealed = tileState !== "down";
            const label = isMatched
              ? `${tile.text}, matched`
              : revealed
                ? `${tile.text}, face up`
                : `Card ${idx + 1}, face down`;

            return (
              <button
                key={tile.tileId}
                type="button"
                className="mf-tile"
                data-state={tileState}
                style={{ ["--tilt" as string]: `${TILTS[idx % TILTS.length]}deg` }}
                aria-label={label}
                aria-pressed={isUp}
                aria-disabled={isMatched || undefined}
                onClick={() => {
                  if (
                    pendingMiss ||
                    state.flippedTileIds.length >= 2 ||
                    isUp ||
                    isMatched
                  ) {
                    return;
                  }
                  initAudio();
                  hapticFeedback("light");
                  playTap(soundEnabled);
                  dispatch({ type: "flip", tileId: tile.tileId, now: Date.now() });
                }}
              >
                <span className="mf-tile__inner" aria-hidden="true">
                  <span className="mf-face mf-face--back qg-paper" />
                  <span className="mf-face mf-face--front qg-paper qg-paper--ruled" lang="en">
                    <span className={`${needsHyphens(tile.text) ? "qg-hyphen " : ""}${tile.kind === "term" ? "mf-face__term" : "mf-face__def"}`}>
                      {tile.text}
                    </span>
                  </span>
                </span>
                {tileState === "hit" ? (
                  <span className="mf-badge mf-badge--hit" aria-hidden="true"><CheckIcon /></span>
                ) : null}
                {tileState === "miss" ? (
                  <span className="mf-badge mf-badge--miss" aria-hidden="true"><CrossIcon /></span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {pendingMiss ? (() => {
        const anchor = pendingMiss.first;
        const picked = pendingMiss.second;
        const answerCard = cardById(anchor.cardId);
        const pickCard = cardById(picked.cardId);
        return (
          <MissSheet
            answerLabel={answerCard.term}
            pickLabel={pickCard.term}
            answerCard={answerCard}
            pickCard={pickCard}
            onExplainMore={requestExplain}
            onContinue={() => setPendingMiss(null)}
          />
        );
      })() : null}
    </div>
  );
}
