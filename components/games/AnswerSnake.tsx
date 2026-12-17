"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { closeGame, hapticFeedback, postResult, requestExplain, requestQuiz } from "@/lib/games/bridge";
import { initAudio, playMatch, playMiss, playTap } from "@/lib/games/sound";
import type { AnswerSnakeResult, Flashcard, StudyDeck } from "@/lib/games/types";
import EmptyState from "@/components/games/ui/EmptyState";
import GameBar from "@/components/games/ui/GameBar";
import { CheckIcon, CrossIcon } from "@/components/games/ui/Icons";
import MissSheet from "@/components/games/ui/MissSheet";
import Results from "@/components/games/ui/Results";
import Scene from "@/components/games/ui/Scene";
import { needsHyphens, useReducedMotion } from "@/components/games/ui/useGameEnv";

/** The strip moves 4 cells a second (game clock; pause and the miss sheet stop it). Slower than
 *  arcade snake on purpose: the player is reading a definition and choosing, not reacting. */
const TICK_MS = 1000 / 4;
const MAX_CARDS = 10;
const MIN_CARDS = 4;
/** Target cell size in px; the grid fits as many columns of about this size as the board allows. */
const CELL_TARGET = 23;
/** Each answer is an index card laid on the board, this many cells wide and tall. */
const CARD_W = 7;
const CARD_H = 3;
const HIT_HOLD_MS = 450;
const MISS_HOLD_MS = 700;

type Dir = { col: number; row: number };
type Cell = { col: number; row: number };
type Grid = { cols: number; rows: number; cell: number };

export type BoardCard = {
  cardId: string;
  term: string;
  col: number;
  row: number;
  isCorrect: boolean;
  state: "idle" | "hit" | "miss" | "gone";
};

type PendingMiss = { answer: Flashcard; pick: Flashcard };

const RIGHT: Dir = { col: 1, row: 0 };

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

export function initialSnake(grid: Grid): Cell[] {
  // The strip starts low on the table, so the answers can spread over the space above it.
  const row = Math.max(0, grid.rows - 4);
  const head = Math.min(grid.cols - 1, 5);
  return [0, 1, 2, 3].map((i) => ({ col: head - i, row }));
}

/** Three answer cards: the target and two distractors with different term text. */
export function pickAnswers(target: Flashcard, all: readonly Flashcard[]): Flashcard[] {
  const seen = new Set<string>([target.term.trim().toLowerCase()]);
  const others: Flashcard[] = [];
  for (const c of shuffle(all.filter((x) => x.id !== target.id))) {
    const t = c.term.trim().toLowerCase();
    if (seen.has(t)) continue;
    seen.add(t);
    others.push(c);
    if (others.length === 2) break;
  }
  return shuffle([target, ...others]);
}

/**
 * Lays the answer cards on free table: never on the strip, never in the few cells ahead of the
 * head, and with a one-cell gap between cards so the strip can pass between them.
 */
export function placeCards(
  answers: readonly Flashcard[],
  targetId: string,
  snake: readonly Cell[],
  dir: Dir,
  grid: Grid,
  keepHintClear = false
): BoardCard[] {
  const blocked = new Set<string>();
  // Before the first move the steering hint lies on the table just ahead of the point.
  const h0 = snake[0];
  if (keepHintClear && h0) {
    for (let c = h0.col + 1; c < grid.cols; c += 1) for (let r = h0.row - 2; r <= h0.row + 2; r += 1) blocked.add(`${c},${r}`);
  }
  for (const s of snake) blocked.add(`${s.col},${s.row}`);
  const head = snake[0];
  if (head) {
    for (let step = 1; step <= 5; step += 1) {
      blocked.add(`${(head.col + dir.col * step + grid.cols) % grid.cols},${(head.row + dir.row * step + grid.rows) % grid.rows}`);
    }
    const zone = keepHintClear ? 1 : 2;  // a strip that has not moved yet needs less room
    for (let dc = -zone; dc <= zone; dc += 1) for (let dr = -zone; dr <= zone; dr += 1) blocked.add(`${head.col + dc},${head.row + dr}`);
  }
  const placed: BoardCard[] = [];
  // gap: free cells kept between cards (sideways), and twice that above and below.
  const fits = (col: number, row: number, gap: number, gapY = gap * 2) => {
    for (let c = col; c < col + CARD_W; c += 1) for (let r = row; r < row + CARD_H; r += 1) if (blocked.has(`${c},${r}`)) return false;
    return placed.every((p) =>
      col + CARD_W + gap <= p.col || p.col + CARD_W + gap <= col || row + CARD_H + gapY <= p.row || p.row + CARD_H + gapY <= row
    );
  };
  // The answers zigzag down the free table: each card is anchored one cell in from the left or
  // the right edge, and of many random layouts the one that spreads the cards furthest apart
  // (and alternates sides from top to bottom) is dealt.
  const top = 1;
  const bottom = grid.rows - 1 - CARD_H;
  const leftCol = 1;
  const rightCol = Math.max(1, grid.cols - 1 - CARD_W);
  const spots: Cell[] = [];
  for (const col of [leftCol, rightCol]) for (let row = top; row <= bottom; row += 1) if (fits(col, row, 0)) spots.push({ col, row });
  // Hard rules, relaxed one step at a time only when the strip leaves no room: two clear cells
  // between cards above and below (then one), and left and right anchors alternating top to bottom.
  let best: Cell[] | null = null;
  for (const [gapY, mustAlternate] of [[2, true], [1, true], [2, false], [1, false]] as const) {
    const clear = (a: Cell, b: Cell) =>
      a.col + CARD_W + 1 <= b.col || b.col + CARD_W + 1 <= a.col || a.row + CARD_H + gapY <= b.row || b.row + CARD_H + gapY <= a.row;
    let bestScore = -Infinity;
    for (let tries = 0; tries < 800 && spots.length > 0; tries += 1) {
      const pick: Cell[] = [];
      for (let k = 0; k < answers.length; k += 1) {
        const c = spots[Math.floor(Math.random() * spots.length)]!;
        if (pick.some((q) => !clear(q, c))) break;
        pick.push(c);
      }
      if (pick.length < answers.length) continue;
      const byRow = [...pick].sort((x, y) => x.row - y.row);
      let minGap = Infinity;
      let alternates = true;
      for (let i = 1; i < byRow.length; i += 1) {
        minGap = Math.min(minGap, byRow[i]!.row - byRow[i - 1]!.row);
        if (byRow[i]!.col === byRow[i - 1]!.col) alternates = false;
      }
      if (mustAlternate && !alternates) continue;
      const spread = byRow[byRow.length - 1]!.row - byRow[0]!.row;
      const score = minGap * 2 + spread;
      if (score > bestScore) { bestScore = score; best = pick; }
    }
    if (best) break;
  }
  answers.forEach((card, k) => {
    let spot: Cell | null = best?.[k] ?? null;
    // No spread layout fits (the strip covers most of the table): any free cell with a gap.
    for (let tries = 0; tries < 400 && !spot; tries += 1) {
      const col = Math.floor(Math.random() * (grid.cols - CARD_W + 1));
      const row = Math.floor(Math.random() * (grid.rows - CARD_H + 1));
      if (fits(col, row, 1, 1)) spot = { col, row };
    }
    for (let tries = 0; tries < 400 && !spot; tries += 1) {
      const col = Math.floor(Math.random() * (grid.cols - CARD_W + 1));
      const row = Math.floor(Math.random() * (grid.rows - CARD_H + 1));
      if (fits(col, row, 0, 0)) spot = { col, row };
    }
    const s = spot ?? { col: 0, row: placed.length * (CARD_H + 1) };
    placed.push({ cardId: card.id, term: card.term, col: s.col, row: s.row, isCorrect: card.id === targetId, state: "idle" });
  });
  return placed;
}

function cardAt(cards: readonly BoardCard[], cell: Cell): BoardCard | undefined {
  return cards.find(
    (c) => c.state === "idle" && cell.col >= c.col && cell.col < c.col + CARD_W && cell.row >= c.row && cell.row < c.row + CARD_H
  );
}

type RunState = {
  cards: Flashcard[];
  index: number;
  wrongByCard: Record<string, number>;
  wrongPicks: number;
  startedAt: number | null;
  finishedAt: number | null;
};

function newRun(deck: StudyDeck): RunState {
  const cards = shuffle(deck.cards).slice(0, MAX_CARDS);
  const wrongByCard: Record<string, number> = {};
  for (const c of cards) wrongByCard[c.id] = 0;
  return { cards, index: 0, wrongByCard, wrongPicks: 0, startedAt: null, finishedAt: null };
}

export function buildAnswerSnakeResult(run: RunState, deck: StudyDeck): AnswerSnakeResult {
  const totalCards = run.cards.length;
  const startMs = run.startedAt ?? Date.now();
  const endMs = run.finishedAt ?? Date.now();
  const denom = totalCards + run.wrongPicks;
  const perCard = run.cards.map((c) => {
    const wp = run.wrongByCard[c.id] ?? 0;
    return { cardId: c.id, wrongPicks: wp, correctFirstTry: wp === 0 };
  });
  return {
    gameId: "answer_snake",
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

type Palette = { strip: string; edge: string; fold: string; head: string; onHead: string; headShade: string; shadow: string };

function readPalette(el: Element): Palette {
  const s = getComputedStyle(el);
  const v = (name: string) => s.getPropertyValue(name).trim();
  return { strip: v("--strip"), edge: v("--strip-edge"), fold: v("--strip-fold"), head: v("--accent-fill"), onHead: v("--on-accent"), headShade: v("--plane-shade"), shadow: v("--scene-shadow") };
}

const isFinePointer = () => typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export default function AnswerSnake({ deck }: { deck: StudyDeck }) {
  const tooSmall = deck.cards.length < MIN_CARDS;
  const reduced = useReducedMotion();

  const [run, setRun] = useState<RunState>(() => newRun(deck));
  const [grid, setGrid] = useState<Grid | null>(null);
  const [boardCards, setBoardCards] = useState<BoardCard[]>([]);
  const [started, setStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [finished, setFinished] = useState(false);
  const [pendingMiss, setPendingMiss] = useState<PendingMiss | null>(null);
  const [soundOn, setSoundOn] = useState(true);
  const [headCell, setHeadCell] = useState<Cell | null>(null);
  const [headDir, setHeadDir] = useState<Dir>(RIGHT);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runRef = useRef(run);
  const gridRef = useRef<Grid | null>(null);
  const cardsRef = useRef<BoardCard[]>([]);
  const snakeRef = useRef<Cell[]>([]);
  const prevSnakeRef = useRef<Cell[]>([]);
  const dirRef = useRef<Dir>(RIGHT);
  const queueRef = useRef<Dir[]>([]);
  const holdRef = useRef(false);   // a card is resolving: check or x showing, or the sheet is open
  const startedRef = useRef(false);
  const postedRef = useRef(false);
  const soundRef = useRef(soundOn);
  const reducedRef = useRef(reduced);
  const pointerRef = useRef<{ x: number; y: number } | null>(null);

  const running = started && !paused && !finished && !pendingMiss;
  const runningRef = useRef(running);

  useLayoutEffect(() => {
    reducedRef.current = reduced;
    runRef.current = run;
    gridRef.current = grid;
    soundRef.current = soundOn;
    runningRef.current = running;
  });

  const setCards = useCallback((next: BoardCard[]) => {
    cardsRef.current = next;
    setBoardCards(next);
  }, []);

  /** Deals the three answer cards for the card at `index`. */
  const deal = useCallback((index: number) => {
    const g = gridRef.current;
    const target = runRef.current.cards[index];
    if (!g || !target) return;
    setCards(placeCards(pickAnswers(target, deck.cards), target.id, snakeRef.current, dirRef.current, g, !startedRef.current));
  }, [deck.cards, setCards]);

  // Measure the table once per run: a fixed number of rows, a cell that fits the board.
  useLayoutEffect(() => {
    if (tooSmall || finished) return;
    const board = boardRef.current;
    if (!board) return;
    const measure = () => {
      const w = board.clientWidth;
      const h = board.clientHeight;
      if (w === 0 || h === 0) return;
      const prev = gridRef.current;
      if (prev) {
        const cell = Math.min(w / prev.cols, h / prev.rows);
        if (Math.abs(cell - prev.cell) > 0.5) setGrid({ ...prev, cell });
        return;
      }
      const cols = Math.max(12, Math.floor(w / CELL_TARGET));
      const cell = w / cols;
      const rows = Math.max(CARD_H * 3 + 4, Math.floor(h / cell));
      const g = { cols, rows, cell: Math.min(cell, h / rows) };
      gridRef.current = g;
      snakeRef.current = initialSnake(g);
      prevSnakeRef.current = snakeRef.current;
      dirRef.current = RIGHT;
      setHeadCell(snakeRef.current[0]!);
      setGrid(g);
      deal(runRef.current.index);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(board);
    return () => ro.disconnect();
  }, [deal, finished, tooSmall]);

  const finishCard = useCallback(() => {
    const nextIndex = runRef.current.index + 1;
    if (nextIndex >= runRef.current.cards.length) {
      setRun((prev) => ({ ...prev, index: nextIndex, finishedAt: Date.now() }));
      setFinished(true);
      return;
    }
    runRef.current = { ...runRef.current, index: nextIndex };
    setRun((prev) => ({ ...prev, index: nextIndex }));
    deal(nextIndex);
    holdRef.current = false;
  }, [deal]);

  /** The head just entered an answer card. */
  const eat = useCallback((hit: BoardCard) => {
    holdRef.current = true;
    const target = runRef.current.cards[runRef.current.index];
    if (!target) return;
    if (hit.isCorrect) {
      hapticFeedback("success");
      playMatch(soundRef.current);
      setCards(cardsRef.current.map((c) => (c === hit ? { ...c, state: "hit" } : c)));
      window.setTimeout(finishCard, reducedRef.current ? 250 : HIT_HOLD_MS);
      return;
    }
    hapticFeedback("warning");
    playMiss(soundRef.current);
    setCards(cardsRef.current.map((c) => (c === hit ? { ...c, state: "miss" } : c)));
    setRun((prev) => ({
      ...prev,
      wrongPicks: prev.wrongPicks + 1,
      wrongByCard: { ...prev.wrongByCard, [target.id]: (prev.wrongByCard[target.id] ?? 0) + 1 },
    }));
    const pick = deck.cards.find((c) => c.id === hit.cardId);
    window.setTimeout(() => {
      if (pick) setPendingMiss({ answer: target, pick });
      else holdRef.current = false;
    }, MISS_HOLD_MS);
  }, [deck.cards, finishCard, setCards]);

  const step = useCallback(() => {
    const g = gridRef.current;
    const snake = snakeRef.current;
    const head = snake[0];
    if (!g || !head) return;
    const next = queueRef.current.shift();
    if (next) {
      dirRef.current = next;
      setHeadDir(next);
    }
    const d = dirRef.current;
    const nh = { col: (head.col + d.col + g.cols) % g.cols, row: (head.row + d.row + g.rows) % g.rows };
    const hit = cardAt(cardsRef.current, nh);
    prevSnakeRef.current = snake;
    // A right answer adds one cell to the strip; nothing takes length away.
    snakeRef.current = hit?.isCorrect ? [nh, ...snake] : [nh, ...snake.slice(0, -1)];
    setHeadCell(nh);
    if (hit) eat(hit);
  }, [eat]);

  // Game clock and drawing. Fixed 6 steps a second; the strip glides between cells each frame.
  useEffect(() => {
    if (tooSmall || finished || !grid) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const dpr = window.devicePixelRatio || 1;
    const w = grid.cols * grid.cell;
    const h = grid.rows * grid.cell;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    let palette = readPalette(canvas);
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onScheme = () => { palette = readPalette(canvas); };
    mq.addEventListener("change", onScheme);

    let raf = 0;
    let last = performance.now();
    let acc = 0;
    const c = grid.cell;

    const draw = () => {
      const moving = runningRef.current && !holdRef.current;
      const t = moving ? acc / TICK_MS : 1;
      const cur = snakeRef.current;
      const prev = prevSnakeRef.current;
      // The strip runs through its cells; only the two ends move between cells, so a turn
      // stays a square fold instead of cutting the corner.
      const at = (cell: Cell) => ({ x: Math.round((cell.col + 0.5) * c), y: Math.round((cell.row + 0.5) * c) });
      const lerp = (from: Cell, to: Cell) => {
        if (Math.abs(from.col - to.col) > 1 || Math.abs(from.row - to.row) > 1) return at(to);
        return { x: Math.round((from.col + (to.col - from.col) * t + 0.5) * c), y: Math.round((from.row + (to.row - from.row) * t + 0.5) * c) };
      };
      const pts: { x: number; y: number }[] = [];
      if (cur[0]) pts.push(lerp(prev[0] ?? cur[0], cur[0]));
      for (let i = 1; i < cur.length; i += 1) pts.push(at(cur[i]!));
      const grew = cur.length > prev.length;
      const oldTail = prev[prev.length - 1];
      const tail = cur[cur.length - 1];
      if (!grew && oldTail && tail && cur.length > 1) pts.push(lerp(oldTail, tail));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const n = pts.length;
      const W = c * 0.7;
      const broken = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) > c * 1.5 || Math.abs(a.y - b.y) > c * 1.5;
      // One continuous paper strip with square folds at the turns.
      const path = (dy: number) => {
        ctx.beginPath();
        pts.forEach((p, i) => {
          const q = pts[i - 1];
          if (!q || broken(q, p)) ctx.moveTo(p.x, p.y + dy);
          else ctx.lineTo(p.x, p.y + dy);
        });
      };
      ctx.lineJoin = "miter";
      ctx.lineCap = "square";
      ctx.lineWidth = W;
      ctx.save();
      ctx.shadowColor = palette.shadow;
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 4;
      ctx.strokeStyle = palette.edge;
      path(3);
      ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = palette.strip;
      path(0);
      ctx.stroke();
      // Every other fold sits a shade lower, and a crease marks where each fold meets the next.
      ctx.lineCap = "butt";
      ctx.strokeStyle = palette.fold;
      for (let i = 1; i < n; i += 2) {
        const a = pts[i - 1]!;
        const b = pts[i]!;
        if (broken(a, b)) continue;
        ctx.beginPath(); ctx.moveTo((a.x + b.x) / 2, (a.y + b.y) / 2); ctx.lineTo(b.x, b.y);
        const nb = pts[i + 1];
        if (nb && !broken(b, nb)) ctx.lineTo((b.x + nb.x) / 2, (b.y + nb.y) / 2);
        ctx.stroke();
      }
      ctx.strokeStyle = palette.edge;
      ctx.lineWidth = 1;
      for (let i = 1; i < n; i += 1) {
        const a = pts[i - 1]!;
        const b = pts[i]!;
        if (broken(a, b)) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 1) continue;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const nx = (-dy / len) * (W / 2);
        const ny = (dx / len) * (W / 2);
        ctx.beginPath(); ctx.moveTo(mx - nx, my - ny); ctx.lineTo(mx + nx, my + ny); ctx.stroke();
      }
      // Head: a folded rust point, like the nose of a paper plane, aimed where the strip goes.
      const hp = pts[0];
      if (hp) {
        const d = queueRef.current[0] && !startedRef.current ? queueRef.current[0] : dirRef.current;
        ctx.save();
        ctx.translate(hp.x, hp.y);
        ctx.rotate(Math.atan2(d.row, d.col));
        const L = c * 0.62;
        const B = W * 0.72;
        const dart = (dy: number) => {
          ctx.beginPath();
          ctx.moveTo(-c * 0.2, -B + dy);
          ctx.lineTo(L, dy);
          ctx.lineTo(-c * 0.2, B + dy);
          ctx.closePath();
        };
        ctx.fillStyle = palette.edge;
        ctx.translate(0, 0);
        dart(2);
        ctx.fill();
        ctx.fillStyle = palette.head;
        dart(0);
        ctx.fill();
        ctx.fillStyle = palette.headShade;
        ctx.beginPath(); ctx.moveTo(-c * 0.2, 0); ctx.lineTo(L, 0); ctx.lineTo(-c * 0.2, B); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = palette.onHead;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(-c * 0.2, 0); ctx.lineTo(L, 0); ctx.stroke();
        ctx.restore();
      }
    };

    const loop = (now: number) => {
      const dt = Math.min(100, now - last);
      last = now;
      if (runningRef.current && !holdRef.current) {
        // At most one step per frame: after a stall the strip catches up gradually instead of
        // jumping cells, so no queued turn is skipped.
        acc = Math.min(acc + dt, TICK_MS * 2);
        if (acc >= TICK_MS) {
          acc -= TICK_MS;
          step();
        }
        if (holdRef.current) acc = 0;
      }
      draw();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      mq.removeEventListener("change", onScheme);
    };
  }, [finished, grid, step, tooSmall]);

  /** Steering: queues a turn (two at most, so a quick double turn lands). Reversals are ignored. */
  const steer = useCallback((d: Dir) => {
    if (finished || pendingMiss || !gridRef.current) return;
    initAudio();
    const lastDir = queueRef.current[queueRef.current.length - 1] ?? dirRef.current;
    const reversal = d.col === -lastDir.col && d.row === -lastDir.row;
    const same = d.col === lastDir.col && d.row === lastDir.row;
    if (!startedRef.current) {
      startedRef.current = true;
      setStarted(true);
      setRun((prev) => ({ ...prev, startedAt: prev.startedAt ?? Date.now() }));
      if (!reversal) dirRef.current = d;
      hapticFeedback("light");
      playTap(soundRef.current);
      return;
    }
    if (paused || reversal || same || queueRef.current.length >= 2) return;
    queueRef.current.push(d);
    hapticFeedback("light");
    playTap(soundRef.current);
  }, [finished, paused, pendingMiss]);

  // Keyboard: arrows and WASD steer; Space or P pauses.
  useEffect(() => {
    if (tooSmall || finished) return;
    const onKey = (e: KeyboardEvent) => {
      if (pendingMiss) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const k = e.key;
      const map: Record<string, Dir> = {
        ArrowUp: { col: 0, row: -1 }, w: { col: 0, row: -1 }, W: { col: 0, row: -1 },
        ArrowDown: { col: 0, row: 1 }, s: { col: 0, row: 1 }, S: { col: 0, row: 1 },
        ArrowLeft: { col: -1, row: 0 }, a: { col: -1, row: 0 }, A: { col: -1, row: 0 },
        ArrowRight: { col: 1, row: 0 }, d: { col: 1, row: 0 }, D: { col: 1, row: 0 },
      };
      const dir = map[k];
      if (dir) {
        e.preventDefault();
        steer(dir);
      } else if ((k === " " && target?.tagName !== "BUTTON") || k === "p" || k === "P") {
        if (!startedRef.current) return;
        e.preventDefault();
        setPaused((v) => !v);
      } else if (k === "Escape" && paused) {
        e.preventDefault();
        setPaused(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [finished, paused, pendingMiss, steer, tooSmall]);

  /** A swipe turns that way; a tap turns toward the tapped side of the head. */
  const onPointerUp = (e: React.PointerEvent) => {
    const s = pointerRef.current;
    pointerRef.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.hypot(dx, dy) >= 24) {
      steer(Math.abs(dx) > Math.abs(dy) ? { col: Math.sign(dx), row: 0 } : { col: 0, row: Math.sign(dy) });
      return;
    }
    const g = gridRef.current;
    const head = snakeRef.current[0];
    const canvas = canvasRef.current;
    if (!g || !head || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    const hx = rect.left + (head.col + 0.5) * g.cell;
    const hy = rect.top + (head.row + 0.5) * g.cell;
    const tx = e.clientX - hx;
    const ty = e.clientY - hy;
    const cur = queueRef.current[queueRef.current.length - 1] ?? dirRef.current;
    if (!startedRef.current) {
      steer(Math.abs(tx) > Math.abs(ty) ? { col: Math.sign(tx) || 1, row: 0 } : { col: 0, row: Math.sign(ty) || 1 });
    } else if (cur.col !== 0) {
      if (Math.abs(ty) > g.cell / 2) steer({ col: 0, row: Math.sign(ty) });
    } else if (Math.abs(tx) > g.cell / 2) {
      steer({ col: Math.sign(tx), row: 0 });
    }
  };

  const restart = () => {
    initAudio();
    hapticFeedback("light");
    playTap(soundOn);
    postedRef.current = false;
    holdRef.current = false;
    startedRef.current = false;
    queueRef.current = [];
    gridRef.current = null;
    setGrid(null);
    setCards([]);
    const r = newRun(deck);
    runRef.current = r;
    setRun(r);
    setStarted(false);
    setPaused(false);
    setFinished(false);
    setPendingMiss(null);
  };

  if (tooSmall) return <EmptyState minCards={MIN_CARDS} onDone={closeGame} />;

  if (finished) {
    const result = buildAnswerSnakeResult(run, deck);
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

  const card = run.cards[run.index];
  const total = run.cards.length;
  const live = boardCards.filter((c) => c.state !== "gone");

  return (
    <div className="qg-root qg-root--scene as" lang="en">
      <Scene />
      <div className="qg-stage as-stage" inert={pendingMiss || paused ? true : undefined}>
        <GameBar
          title="Answer Snake"
          position={`Card ${Math.min(run.index + 1, total)} of ${total}`}
          progress={total > 0 ? run.index / total : 0}
          soundOn={soundOn}
          onToggleSound={() => setSoundOn((v) => !v)}
          onClose={closeGame}
          paused={paused}
          onTogglePause={started ? () => setPaused((v) => !v) : undefined}
        />

        <div className="qg-paper qr-prompt as-prompt" aria-live="polite">
          <span className="qg-paper__rule" aria-hidden="true" />
          <p className="qr-prompt__label">Steer into the term that means</p>
          <p className="qr-prompt__def">{card?.definition}</p>
        </div>

        <div
          className="as-board"
          ref={boardRef}
          role="group"
          aria-label={`Answers on the table: ${live.map((c) => c.term).join(", ")}. Steer with the arrow keys or swipe.`}
          onPointerDown={(e) => { pointerRef.current = { x: e.clientX, y: e.clientY }; }}
          onPointerUp={onPointerUp}
          onPointerCancel={() => { pointerRef.current = null; }}
        >
          {grid ? (
            <div
              className="as-grid"
              data-cols={grid.cols}
              data-rows={grid.rows}
              data-head={headCell ? `${headCell.col},${headCell.row}` : undefined}
              data-dir={`${headDir.col},${headDir.row}`}
              style={{
                width: grid.cols * grid.cell,
                height: grid.rows * grid.cell,
                ["--cell" as string]: `${grid.cell}px`,
              }}
            >
              {boardCards.map((b, i) => b.state === "gone" ? null : (
                <div
                  key={`${run.index}-${b.cardId}`}
                  className="qg-paper as-card"
                  data-state={b.state}
                  data-col={b.col}
                  data-row={b.row}
                  data-w={CARD_W}
                  data-h={CARD_H}
                  aria-hidden="true"
                  style={{
                    left: b.col * grid.cell,
                    top: b.row * grid.cell,
                    width: CARD_W * grid.cell,
                    height: CARD_H * grid.cell,
                    ["--tilt" as string]: `${[-0.6, 0.5, -0.3][i % 3]}deg`,
                    ["--i" as string]: i,
                  }}
                >
                  <span className={`as-card__term${needsHyphens(b.term) ? " qg-hyphen" : ""}`} lang="en">{b.term}</span>
                </div>
              ))}
              {/* The check or x sits above the strip, on the top corner away from where the point came in. */}
              {boardCards.map((b) => {
                if (b.state !== "hit" && b.state !== "miss") return null;
                const fromRight = headCell ? headCell.col >= b.col + CARD_W / 2 : false;
                const x = fromRight ? b.col * grid.cell + 6 : (b.col + CARD_W) * grid.cell - 30;
                return (
                  <span
                    key={`badge-${b.cardId}`}
                    className={`mf-badge as-badge mf-badge--${b.state === "hit" ? "hit" : "miss"}`}
                    aria-hidden="true"
                    style={{ left: x, top: b.row * grid.cell - 6 }}
                  >
                    {b.state === "hit" ? <CheckIcon /> : <CrossIcon />}
                  </span>
                );
              })}
              <canvas ref={canvasRef} className="as-snake" aria-hidden="true" />
              {!started && headCell ? (
                // A paper chip on the table just ahead of the point, until the first move.
                <p className="as-hint" style={{ top: (headCell.row + 0.5) * grid.cell, left: (headCell.col + 1.4) * grid.cell }}>
                  {isFinePointer() ? "Press an arrow key to start" : "Swipe or tap to turn"}
                </p>
              ) : null}
            </div>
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
            // The wrong card leaves the table; the same definition stays until the strip finds it.
            setCards(cardsRef.current.map((c) => (c.state === "miss" ? { ...c, state: "gone" } : c)));
            setPendingMiss(null);
            holdRef.current = false;
          }}
        />
      ) : null}
    </div>
  );
}
