import { test } from "node:test";
import assert from "node:assert/strict";
import deck from "./fixtures/sample-deck.json";
import { buildAnswerSnakeResult, initialSnake, pickAnswers, placeCards } from "../../components/games/AnswerSnake";
import { buildTrueFalseResult, createNextStatement } from "../../components/games/TrueFalseSprint";
import type { StudyDeck } from "./types";

const study: StudyDeck = { noteId: "n", profileId: "p", title: deck.title, cards: deck.cards };

test("snake answer cards never overlap the strip, each other, or the edge", () => {
  for (const rows of [18, 20, 22, 24]) {
    const grid = { cols: 15, rows, cell: 23 };
    const snake = initialSnake(grid);
    for (let i = 0; i < 200; i += 1) {
      const target = study.cards[i % study.cards.length]!;
      const cards = placeCards(pickAnswers(target, study.cards), target.id, snake, { col: 1, row: 0 }, grid, i % 2 === 0);
      assert.equal(cards.length, 3);
      assert.equal(cards.filter((c) => c.isCorrect).length, 1);
      for (const c of cards) {
        assert.ok(c.col >= 0 && c.col + 7 <= grid.cols && c.row >= 0 && c.row + 3 <= grid.rows, "inside the table");
        for (const s of snake) assert.ok(!(s.col >= c.col && s.col < c.col + 7 && s.row >= c.row && s.row < c.row + 3), "not on the strip");
      }
      for (let a = 0; a < 3; a += 1) for (let b = a + 1; b < 3; b += 1) {
        const p = cards[a]!, q = cards[b]!;
        const apart = p.col + 7 <= q.col || q.col + 7 <= p.col || p.row + 3 <= q.row || q.row + 3 <= p.row;
        assert.ok(apart, "cards do not overlap");
      }
    }
  }
});

test("snake answers carry three different terms, one of them the target", () => {
  const t = study.cards[0]!;
  const a = pickAnswers(t, study.cards);
  assert.equal(new Set(a.map((c) => c.term)).size, 3);
  assert.ok(a.some((c) => c.id === t.id));
});

test("snake result keeps the payload formula", () => {
  const cards = study.cards.slice(0, 10);
  const wrongByCard: Record<string, number> = {};
  cards.forEach((c, i) => { wrongByCard[c.id] = i < 2 ? 1 : 0; });
  const r = buildAnswerSnakeResult({ cards, index: 10, wrongByCard, wrongPicks: 2, startedAt: 1000, finishedAt: 61000 }, study);
  assert.equal(r.gameId, "answer_snake");
  assert.equal(r.totalCards, 10);
  assert.equal(r.accuracy, Math.round((10 / 12) * 100) / 100);
  assert.deepEqual(r.reviewCardIds, [cards[0]!.id, cards[1]!.id]);
  assert.equal(r.durationMs, 60000);
});

test("true/false: a false statement never shows the term's own definition", () => {
  for (let i = 0; i < 300; i += 1) {
    const s = createNextStatement(study.cards, null);
    if (!s.isTrue) assert.notEqual(s.shownDefinition, s.card.definition);
    else assert.equal(s.shownDefinition, s.card.definition);
  }
});

test("true/false result keeps the payload formula", () => {
  const stats = { c01: { shown: 2, correct: 1 }, c02: { shown: 1, correct: 1 } };
  const r = buildTrueFalseResult(study, stats, 3, 2, 0, 60000);
  assert.equal(r.gameId, "true_false");
  assert.equal(r.accuracy, 0.67);
  assert.deepEqual(r.reviewCardIds, ["c01"]);
  assert.equal(r.perCard.length, 2);
  assert.equal(buildTrueFalseResult(study, {}, 0, 0, 0, 60000).accuracy, 0);
});
