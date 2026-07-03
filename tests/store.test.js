import { test, assert, assertEqual } from "./run.js";
import { createStore, starsFor, accuracyFor, needsHelp } from "../js/store.js";

function fakeStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => { data[k] = String(v); },
    _data: data,
  };
}

const KEY = "mathquest.progress.v1";
const fixedToday = () => "2026-07-03";

test("store: fresh storage yields empty progress", () => {
  const s = createStore(fakeStorage(), fixedToday);
  assertEqual(s.getProgress().activities, {});
  assertEqual(s.getActivity("multiplication/area-model"), {
    rounds: 0, bestScore: 0, firstTryCorrect: 0, firstTryAttempts: 0, lastPlayed: null,
  });
});

test("store: recordAnswer updates attempts, correct count, daily counter", () => {
  const s = createStore(fakeStorage(), fixedToday);
  s.recordAnswer("multiplication/times-tables", true);
  s.recordAnswer("multiplication/times-tables", false);
  const a = s.getActivity("multiplication/times-tables");
  assertEqual(a.firstTryAttempts, 2);
  assertEqual(a.firstTryCorrect, 1);
  assertEqual(a.lastPlayed, "2026-07-03");
  assertEqual(s.getProgress().daily["2026-07-03"], 2);
});

test("store: recordRound tracks rounds and best score", () => {
  const s = createStore(fakeStorage(), fixedToday);
  s.recordRound("multiplication/times-tables", 7);
  s.recordRound("multiplication/times-tables", 9);
  s.recordRound("multiplication/times-tables", 4);
  const a = s.getActivity("multiplication/times-tables");
  assertEqual(a.rounds, 3);
  assertEqual(a.bestScore, 9);
});

test("store: persists and reloads through storage", () => {
  const storage = fakeStorage();
  createStore(storage, fixedToday).recordRound("x/y", 8);
  const again = createStore(storage, fixedToday);
  assertEqual(again.getActivity("x/y").bestScore, 8);
});

test("store: corrupt data is backed up and reset, never throws", () => {
  const storage = fakeStorage({ [KEY]: "{not json!!" });
  const s = createStore(storage, fixedToday);
  assertEqual(s.getProgress().activities, {});
  assertEqual(storage._data["mathquest.progress.corrupt"], "{not json!!");
});

test("store: wrong-shape data is treated as corrupt", () => {
  const storage = fakeStorage({ [KEY]: JSON.stringify({ version: 99 }) });
  const s = createStore(storage, fixedToday);
  assertEqual(s.getProgress().version, 1);
});

test("store: daily entries older than 60 days are pruned on write", () => {
  const storage = fakeStorage({
    [KEY]: JSON.stringify({
      version: 1, activities: {}, settings: { muted: false },
      daily: { "2026-01-01": 5, "2026-07-01": 3 },
    }),
  });
  const s = createStore(storage, fixedToday);
  s.recordAnswer("a/b", true);
  const daily = s.getProgress().daily;
  assert(!("2026-01-01" in daily), "old entry should be pruned");
  assertEqual(daily["2026-07-01"], 3);
});

test("store: settings round-trip with defaults", () => {
  const s = createStore(fakeStorage(), fixedToday);
  assertEqual(s.getSetting("muted"), false);
  s.setSetting("muted", true);
  assertEqual(s.getSetting("muted"), true);
});

test("store: export/import round-trip", () => {
  const s1 = createStore(fakeStorage(), fixedToday);
  s1.recordRound("m/a", 10);
  const s2 = createStore(fakeStorage(), fixedToday);
  s2.importJSON(s1.exportJSON());
  assertEqual(s2.getActivity("m/a").bestScore, 10);
});

test("store: importJSON rejects invalid payloads and keeps data", () => {
  const s = createStore(fakeStorage(), fixedToday);
  s.recordRound("m/a", 5);
  let threw = false;
  try { s.importJSON(JSON.stringify({ hello: "world" })); } catch { threw = true; }
  assert(threw, "should throw on invalid backup");
  assertEqual(s.getActivity("m/a").bestScore, 5);
});

test("store: reset wipes everything", () => {
  const s = createStore(fakeStorage(), fixedToday);
  s.recordRound("m/a", 5);
  s.reset();
  assertEqual(s.getActivity("m/a").rounds, 0);
});

test("stars: 0 before first round", () =>
  assertEqual(starsFor({ rounds: 0, bestScore: 0, firstTryCorrect: 0, firstTryAttempts: 0, lastPlayed: null }), 0));
test("stars: 1 for finishing a round", () =>
  assertEqual(starsFor({ rounds: 1, bestScore: 5, firstTryCorrect: 0, firstTryAttempts: 0, lastPlayed: null }), 1));
test("stars: 2 for best score 8", () =>
  assertEqual(starsFor({ rounds: 2, bestScore: 8, firstTryCorrect: 0, firstTryAttempts: 0, lastPlayed: null }), 2));
test("stars: 3 for perfect 10", () =>
  assertEqual(starsFor({ rounds: 2, bestScore: 10, firstTryCorrect: 0, firstTryAttempts: 0, lastPlayed: null }), 3));

test("accuracy: null with no attempts", () =>
  assertEqual(accuracyFor({ firstTryCorrect: 0, firstTryAttempts: 0 }), null));
test("accuracy: fraction of first-try correct", () =>
  assertEqual(accuracyFor({ firstTryCorrect: 3, firstTryAttempts: 4 }), 0.75));

test("needsHelp: false under 20 attempts even if accuracy low", () =>
  assertEqual(needsHelp({ firstTryCorrect: 2, firstTryAttempts: 19 }), false));
test("needsHelp: true at 20 attempts and accuracy below 0.65", () =>
  assertEqual(needsHelp({ firstTryCorrect: 12, firstTryAttempts: 20 }), true));
test("needsHelp: false at 0.65 or better", () =>
  assertEqual(needsHelp({ firstTryCorrect: 13, firstTryAttempts: 20 }), false));
