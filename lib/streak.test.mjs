import assert from "node:assert/strict";
import test from "node:test";
import { addDay, streakOf } from "./streak.ts";

// 24 December 2026 is a Thursday; its week runs from Monday 21 to Sunday 27.
const now = new Date(2026, 11, 24, 23, 30);
const add = (...days) => days.reduce((text, d) => addDay(text, new Date(2026, 11, d, 12)), "");

test("a streak counts weeks in a row, however often someone buys in one of them", () => {
  const s = streakOf(add(8, 9, 14, 20, 21, 24), now);
  assert.deepEqual([s.weeks, s.done, s.best], [3, true, 3]);
  assert.deepEqual(s.recent, [false, false, false, false, true, true, true]);
});

test("it stays alive until this week is over, and starts again after a missed week", () => {
  const waiting = streakOf(add(8, 20), now);
  assert.deepEqual([waiting.weeks, waiting.done, waiting.left], [2, false, 4]);
  const missed = streakOf(add(1, 8, 24), now);
  assert.deepEqual([missed.weeks, missed.best], [1, 2]);
  assert.equal(streakOf(add(1, 8), now).weeks, 0);
});

test("weeks run over the new year, and the last day of a week has one day left", () => {
  const text = addDay(add(30), new Date(2027, 0, 4));
  assert.equal(streakOf(text, new Date(2027, 0, 10)).weeks, 2);
  assert.equal(streakOf(text, new Date(2027, 0, 10)).left, 1);
});

test("nothing or junk in the storage is no streak, and a day is kept once", () => {
  assert.deepEqual([streakOf("", now).weeks, streakOf("x,,2026-99-99", now).best], [0, 0]);
  assert.equal(add(24, 24), "2026-12-24");
});
