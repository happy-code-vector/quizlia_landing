import { test } from "node:test";
import assert from "node:assert/strict";
import { endAt, formatRemaining, isStale, normalizeMinutes, parseSession, remainingMs, withMinutes, STALE_AFTER_MS, type TimerSession } from "./studyTimer";

const start = 1_800_000_000_000;
const s: TimerSession = { startedAt: start, minutes: 25, noteId: "abc", noteTitle: "Photosynthesis" };

test("countdown comes from the stored start, not from ticks", () => {
  assert.equal(endAt(s), start + 25 * 60_000);
  assert.equal(remainingMs(s, start + 10 * 60_000), 15 * 60_000);
  assert.equal(remainingMs(s, start + 26 * 60_000), 0);
});

test("format: minutes and seconds, hours for 60, never 0:00 early", () => {
  assert.equal(formatRemaining(25 * 60_000), "25:00");
  assert.equal(formatRemaining(61_000), "1:01");
  assert.equal(formatRemaining(60 * 60_000), "1:00:00");
  assert.equal(formatRemaining(400), "0:01");
  assert.equal(formatRemaining(0), "0:00");
});

test("lengths: only 25, 50, 60; anything else is 25", () => {
  assert.equal(normalizeMinutes(50), 50);
  assert.equal(normalizeMinutes(90), 25);
  assert.equal(withMinutes(s, 60).startedAt, start);
  assert.equal(endAt(withMinutes(s, 60)), start + 60 * 60_000);
});

test("parse: round-trips a session and rejects bad data", () => {
  assert.deepEqual(parseSession(JSON.stringify(s)), s);
  assert.equal(parseSession(null), null);
  assert.equal(parseSession("{not json"), null);
  assert.equal(parseSession(JSON.stringify({ ...s, minutes: 7 })), null);
  assert.equal(parseSession(JSON.stringify({ ...s, noteId: "" })), null);
});

test("stale: an end hours old is closed quietly", () => {
  assert.equal(isStale(s, endAt(s) + 60_000), false);
  assert.equal(isStale(s, endAt(s) + STALE_AFTER_MS + 1), true);
});
