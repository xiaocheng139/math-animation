import { test, assert, assertEqual } from "./run.js";
import { ROUND_LENGTH, newRound, answer, randInt, shuffle } from "../js/quiz.js";

test("round: starts at question 0 with score 0", () => {
  assertEqual(newRound(), { index: 0, score: 0, streak: 0, attempted: false, done: false });
});

test("round: first-try correct scores, streaks, advances", () => {
  const { state, event } = answer(newRound(), true);
  assertEqual(event, "correct");
  assertEqual(state.index, 1);
  assertEqual(state.score, 1);
  assertEqual(state.streak, 1);
});

test("round: wrong first try gives hint, no advance, breaks streak", () => {
  let s = answer(newRound(), true).state;
  const { state, event } = answer(s, false);
  assertEqual(event, "hint");
  assertEqual(state.index, 1);
  assertEqual(state.streak, 0);
  assertEqual(state.attempted, true);
});

test("round: correct on retry advances without scoring", () => {
  const afterHint = answer(newRound(), false).state;
  const { state, event } = answer(afterHint, true);
  assertEqual(event, "correct-retry");
  assertEqual(state.index, 1);
  assertEqual(state.score, 0);
});

test("round: second wrong reveals and advances", () => {
  const afterHint = answer(newRound(), false).state;
  const { state, event } = answer(afterHint, false);
  assertEqual(event, "reveal");
  assertEqual(state.index, 1);
  assertEqual(state.score, 0);
});

test("round: completes after 10 questions", () => {
  let state = newRound();
  for (let i = 0; i < ROUND_LENGTH; i++) state = answer(state, true).state;
  assertEqual(state.done, true);
  assertEqual(state.score, 10);
});

test("randInt: stays within inclusive bounds", () => {
  for (let i = 0; i < 200; i++) {
    const n = randInt(2, 9);
    assert(n >= 2 && n <= 9 && Number.isInteger(n), `out of range: ${n}`);
  }
});

test("shuffle: keeps all elements", () => {
  const out = shuffle([1, 2, 3, 4, 5]);
  assertEqual([...out].sort(), [1, 2, 3, 4, 5]);
});
