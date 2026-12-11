import { test } from "node:test";
import assert from "node:assert/strict";
import { sanitizeQuizzes, withCleanQuizzes } from "./quiz-sanitize";

const q = (over: object = {}) => ({
  question: "Which planet is red?",
  options: ["Venus", "Mars", "Jupiter", "Saturn"],
  correct_answer: "Mars",
  explanation: "Iron oxide.",
  ...over,
});

test("a good question passes unchanged", () => {
  assert.deepEqual(sanitizeQuizzes([q()]), [q()]);
});

test("case, spaces, letters and indexes are repaired to the option text", () => {
  for (const correct_answer of [" mars ", "B", "b)", 1]) {
    assert.equal(sanitizeQuizzes([q({ correct_answer })])[0].correct_answer, "Mars", String(correct_answer));
  }
});

test("a question whose answer is not an option is removed", () => {
  assert.deepEqual(sanitizeQuizzes([q({ correct_answer: "Pluto" })]), []);
  assert.deepEqual(sanitizeQuizzes([q({ correct_answer: 9 })]), []);
});

test("repeated and empty choices are removed; one choice is not a question", () => {
  assert.deepEqual(sanitizeQuizzes([q({ options: ["Mars", "mars ", "", "Venus"] })])[0].options, ["Mars", "Venus"]);
  assert.deepEqual(sanitizeQuizzes([q({ options: ["Mars", "Mars"] })]), []);
});

test("a letter answer still points at the original position after cleanup", () => {
  const cleaned = sanitizeQuizzes([q({ options: ["Venus", "Venus", "Mars"], correct_answer: "C" })]);
  assert.equal(cleaned[0].correct_answer, "Mars");
});

test("repeated questions are removed", () => {
  assert.equal(sanitizeQuizzes([q(), q()]).length, 1);
});

test("withCleanQuizzes leaves data without quizzes alone", () => {
  const note = { title: "x" };
  assert.equal(withCleanQuizzes(note), note);
});
