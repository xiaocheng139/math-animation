# Math Quest — Platform + Multiplication Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the Math Quest website platform (shell, router, progress store, practice engine, parent dashboard, test harness) with the Multiplication topic fully playable (3 activities, including the port of the existing grid animator).

**Architecture:** Vanilla ES-module SPA in one `index.html` with a hash router. A data-driven registry describes topics/activities; activity modules are lazy-loaded and export `mountPlay(container, ctx)` + `generateQuestion(prev)`. Progress lives in one localStorage key; stars/accuracy are always computed from stored stats. Pure logic (store, round state machine, route parsing, question generators) is tested in a zero-dependency browser test page; UI is verified in a served browser.

**Tech Stack:** HTML + CSS + vanilla JavaScript (ES modules). No dependencies, no build step. Serve with `python3 -m http.server 8000`.

**Spec:** `docs/superpowers/specs/2026-07-03-math-quest-website-design.md`

**Deviation from spec (approved rationale):** `assets/mascot.svg` is replaced by an inline SVG template function `mascotSVG(mood)` in `js/ui.js` — expressions switch without fetch plumbing. The ported area-model styles live in `css/area-model.css` (scoped copy of the old `styles.css`) rather than merged into `components.css`.

## Global Constraints

- Vanilla JS ES modules only. No npm, no build step, no external CDN/fonts/libraries.
- English only. Kid-facing copy is short, playful, encouraging; never punishing.
- 2D flat visuals. No isometric/3D. Emoji are used as icons.
- localStorage key: `mathquest.progress.v1`; corrupt backup key: `mathquest.progress.corrupt`.
- Star rules (computed, never stored): ⭐ `rounds >= 1`, ⭐⭐ `bestScore >= 8`, ⭐⭐⭐ `bestScore >= 10`.
- Practice rounds are exactly 10 questions (`ROUND_LENGTH = 10`). Only first-try correct counts toward score. Wrong → hint + retry; second wrong → reveal answer and advance.
- "Needs help" flag: `firstTryAttempts >= 20 && accuracy < 0.65`.
- Daily counters pruned past 60 days.
- Topic colors: multiplication purple, division teal, fractions coral, factors-multiples pink, decimals amber.
- All tests live in `tests/`, run by opening `http://localhost:8000/tests/tests.html` — page must show "All N tests passed" in green.
- Commit after every task with the trailer `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.

---

### Task 1: Browser test harness

**Files:**
- Create: `tests/run.js`
- Create: `tests/tests.html`

**Interfaces:**
- Produces: `test(name, fn)`, `assert(cond, msg)`, `assertEqual(actual, expected, msg)`, `render()` from `tests/run.js`. All later test files import these.

- [ ] **Step 1: Write `tests/run.js`**

```js
const results = [];

export function test(name, fn) {
  try {
    fn();
    results.push({ name, ok: true });
  } catch (error) {
    results.push({ name, ok: false, error });
  }
}

export function assert(cond, msg = "assertion failed") {
  if (!cond) throw new Error(msg);
}

export function assertEqual(actual, expected, msg = "") {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) throw new Error(`${msg} expected ${b}, got ${a}`.trim());
}

export function render() {
  const failed = results.filter((r) => !r.ok);
  document.querySelector("#results").innerHTML = results
    .map(
      (r) =>
        `<li class="${r.ok ? "pass" : "fail"}">${r.ok ? "✓" : "✗"} ${r.name}${
          r.ok ? "" : ` — ${r.error.message}`
        }</li>`
    )
    .join("");
  const summary = document.querySelector("#summary");
  summary.textContent =
    failed.length === 0
      ? `All ${results.length} tests passed`
      : `${failed.length} of ${results.length} tests FAILED`;
  summary.className = failed.length === 0 ? "pass" : "fail";
}
```

- [ ] **Step 2: Write `tests/tests.html` with one smoke test**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Math Quest tests</title>
    <style>
      body { font-family: ui-monospace, Menlo, monospace; padding: 2rem; }
      .pass { color: #1a7f37; }
      .fail { color: #cf222e; }
      #summary { font-weight: bold; font-size: 1.2rem; margin-bottom: 1rem; }
      ul { list-style: none; padding: 0; }
      li { margin: 2px 0; }
    </style>
  </head>
  <body>
    <p id="summary">Running…</p>
    <ul id="results"></ul>
    <script type="module">
      import { test, assertEqual, render } from "./run.js";
      test("harness smoke test", () => assertEqual(1 + 1, 2));
      render();
    </script>
  </body>
</html>
```

Later tasks add `await import("./store.test.js");` style lines above `render()` — imports must stay before the `render()` call.

- [ ] **Step 3: Verify in browser**

Run: `cd /Users/xiaocheng/Documents/Repos/math-animation && python3 -m http.server 8000` (leave running; reuse for all later tasks).
Open `http://localhost:8000/tests/tests.html`.
Expected: green "All 1 tests passed".

- [ ] **Step 4: Commit**

```bash
git add tests/
git commit -m "feat: add zero-dependency browser test harness"
```

---

### Task 2: Progress store with derived stats

**Files:**
- Create: `js/store.js`
- Create: `tests/store.test.js`
- Modify: `tests/tests.html` (add import)

**Interfaces:**
- Consumes: `test/assert/assertEqual` from Task 1.
- Produces from `js/store.js`:
  - `createStore(storage, today?)` → store object (for tests, with fake storage)
  - `store` — default instance bound to `window.localStorage`
  - Store methods: `getProgress()`, `getActivity(id)` → `{rounds, bestScore, firstTryCorrect, firstTryAttempts, lastPlayed}`, `recordAnswer(id, firstTryCorrect)`, `recordRound(id, score)`, `getSetting(key)`, `setSetting(key, value)`, `exportJSON()` → string, `importJSON(text)` (throws on invalid), `reset()`
  - Pure: `starsFor(activityStats)` → 0–3, `accuracyFor(activityStats)` → 0–1 or null, `needsHelp(activityStats)` → boolean

- [ ] **Step 1: Write failing tests `tests/store.test.js`**

```js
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
```

- [ ] **Step 2: Add to `tests/tests.html`** (before `render()`):

```js
await import("./store.test.js");
```

Reload `http://localhost:8000/tests/tests.html`. Expected: FAIL — module `../js/store.js` not found.

- [ ] **Step 3: Implement `js/store.js`**

```js
const KEY = "mathquest.progress.v1";
const CORRUPT_KEY = "mathquest.progress.corrupt";
const DAILY_KEEP_DAYS = 60;

const emptyActivity = () => ({
  rounds: 0, bestScore: 0, firstTryCorrect: 0, firstTryAttempts: 0, lastPlayed: null,
});

const emptyProgress = () => ({
  version: 1, activities: {}, daily: {}, settings: { muted: false },
});

const isoToday = () => new Date().toISOString().slice(0, 10);

function pruneDaily(progress, todayStr) {
  const cutoff = new Date(todayStr + "T00:00:00Z");
  cutoff.setUTCDate(cutoff.getUTCDate() - DAILY_KEEP_DAYS);
  const cut = cutoff.toISOString().slice(0, 10);
  for (const key of Object.keys(progress.daily)) {
    if (key < cut) delete progress.daily[key];
  }
}

function validShape(data) {
  return (
    data !== null &&
    typeof data === "object" &&
    data.version === 1 &&
    typeof data.activities === "object" && data.activities !== null &&
    typeof data.daily === "object" && data.daily !== null
  );
}

function normalize(data) {
  return {
    ...emptyProgress(),
    ...data,
    settings: { ...emptyProgress().settings, ...(data.settings ?? {}) },
  };
}

export function createStore(storage, today = isoToday) {
  let cache = null;

  function load() {
    if (cache) return cache;
    let raw = null;
    try { raw = storage.getItem(KEY); } catch { /* storage unavailable */ }
    if (raw == null) {
      cache = emptyProgress();
      return cache;
    }
    try {
      const data = JSON.parse(raw);
      if (!validShape(data)) throw new Error("bad shape");
      cache = normalize(data);
    } catch {
      try { storage.setItem(CORRUPT_KEY, raw); } catch { /* best effort */ }
      cache = emptyProgress();
    }
    return cache;
  }

  function save() {
    try { storage.setItem(KEY, JSON.stringify(cache)); } catch { /* stay in memory */ }
  }

  function activity(progress, id) {
    return progress.activities[id] ?? (progress.activities[id] = emptyActivity());
  }

  return {
    getProgress: () => load(),
    getActivity(id) {
      return { ...emptyActivity(), ...(load().activities[id] ?? {}) };
    },
    recordAnswer(id, firstTryCorrect) {
      const p = load();
      const a = activity(p, id);
      a.firstTryAttempts += 1;
      if (firstTryCorrect) a.firstTryCorrect += 1;
      a.lastPlayed = today();
      p.daily[today()] = (p.daily[today()] ?? 0) + 1;
      pruneDaily(p, today());
      save();
    },
    recordRound(id, score) {
      const p = load();
      const a = activity(p, id);
      a.rounds += 1;
      a.bestScore = Math.max(a.bestScore, score);
      a.lastPlayed = today();
      save();
    },
    getSetting: (key) => load().settings[key],
    setSetting(key, value) {
      load().settings[key] = value;
      save();
    },
    exportJSON: () => JSON.stringify(load(), null, 2),
    importJSON(text) {
      const data = JSON.parse(text);
      if (!validShape(data)) throw new Error("Not a Math Quest backup file");
      cache = normalize(data);
      save();
    },
    reset() {
      cache = emptyProgress();
      save();
    },
  };
}

export function starsFor(a) {
  let stars = 0;
  if (a.rounds >= 1) stars += 1;
  if (a.bestScore >= 8) stars += 1;
  if (a.bestScore >= 10) stars += 1;
  return stars;
}

export function accuracyFor(a) {
  return a.firstTryAttempts === 0 ? null : a.firstTryCorrect / a.firstTryAttempts;
}

export function needsHelp(a) {
  const acc = accuracyFor(a);
  return a.firstTryAttempts >= 20 && acc !== null && acc < 0.65;
}

export const store = createStore(window.localStorage);
```

- [ ] **Step 4: Reload tests page**

Expected: green "All 21 tests passed" (1 smoke + 20 new).

- [ ] **Step 5: Commit**

```bash
git add js/store.js tests/store.test.js tests/tests.html
git commit -m "feat: add progress store with derived stars, accuracy, needs-help"
```

---

### Task 3: Practice round state machine + shared random helpers

**Files:**
- Create: `js/quiz.js` (pure logic only; DOM engine added in Task 7)
- Create: `tests/quiz.test.js`
- Modify: `tests/tests.html` (add import)

**Interfaces:**
- Produces from `js/quiz.js`:
  - `ROUND_LENGTH` = 10
  - `newRound()` → `{index, score, streak, attempted, done}`
  - `answer(state, isCorrect)` → `{state, event}` where event ∈ `"correct" | "correct-retry" | "hint" | "reveal"`
  - `randInt(min, max)` — inclusive both ends
  - `shuffle(array)` — returns new shuffled array

- [ ] **Step 1: Write failing tests `tests/quiz.test.js`**

```js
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
```

- [ ] **Step 2: Add `await import("./quiz.test.js");` to `tests/tests.html`, reload**

Expected: FAIL — `../js/quiz.js` not found.

- [ ] **Step 3: Implement pure logic in `js/quiz.js`**

```js
export const ROUND_LENGTH = 10;

export function newRound() {
  return { index: 0, score: 0, streak: 0, attempted: false, done: false };
}

export function answer(state, isCorrect) {
  if (isCorrect) {
    const first = !state.attempted;
    const index = state.index + 1;
    return {
      state: {
        index,
        score: state.score + (first ? 1 : 0),
        streak: first ? state.streak + 1 : 0,
        attempted: false,
        done: index >= ROUND_LENGTH,
      },
      event: first ? "correct" : "correct-retry",
    };
  }
  if (!state.attempted) {
    return { state: { ...state, attempted: true, streak: 0 }, event: "hint" };
  }
  const index = state.index + 1;
  return {
    state: { index, score: state.score, streak: 0, attempted: false, done: index >= ROUND_LENGTH },
    event: "reveal",
  };
}

export function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function shuffle(array) {
  const out = [...array];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
```

- [ ] **Step 4: Reload tests page** — Expected: all green (29 tests).

- [ ] **Step 5: Commit**

```bash
git add js/quiz.js tests/quiz.test.js tests/tests.html
git commit -m "feat: add practice round state machine and random helpers"
```

---

### Task 4: Registry and route parsing

**Files:**
- Create: `js/registry.js`
- Create: `js/main.js` (route parsing only; boot/render added in Task 5)
- Create: `tests/routes.test.js`
- Modify: `tests/tests.html` (add import)

**Interfaces:**
- Produces from `js/registry.js`:
  - `registry` — array of topics `{id, name, emoji, color, status: "ready"|"soon", tagline, activities: [{id, name, emoji, blurb, load?}]}`
  - `getTopic(id)` → topic or undefined; `getActivity(topicId, activityId)` → activity or undefined
- Produces from `js/main.js`:
  - `parseRoute(hash)` → `{page: "home"}` | `{page:"topic", topicId}` | `{page:"learn", topicId, activityId}` | `{page:"dashboard"}`

- [ ] **Step 1: Write failing tests `tests/routes.test.js`**

```js
import { test, assertEqual } from "./run.js";
import { parseRoute } from "../js/main.js";
import { registry, getTopic, getActivity } from "../js/registry.js";

test("routes: empty and #/ go home", () => {
  assertEqual(parseRoute(""), { page: "home" });
  assertEqual(parseRoute("#/"), { page: "home" });
});
test("routes: topic", () =>
  assertEqual(parseRoute("#/topic/multiplication"), { page: "topic", topicId: "multiplication" }));
test("routes: learn", () =>
  assertEqual(parseRoute("#/learn/multiplication/area-model"), {
    page: "learn", topicId: "multiplication", activityId: "area-model",
  }));
test("routes: grown-ups", () => assertEqual(parseRoute("#/grown-ups"), { page: "dashboard" }));
test("routes: junk goes home", () => assertEqual(parseRoute("#/banana/split"), { page: "home" }));

test("registry: multiplication is ready with 3 loadable activities", () => {
  const t = getTopic("multiplication");
  assertEqual(t.status, "ready");
  assertEqual(t.activities.length, 3);
  assertEqual(t.activities.every((a) => typeof a.load === "function"), true);
});
test("registry: wave-two topics are coming soon", () => {
  for (const id of ["geometry", "measurement", "data-graphs", "algebra-thinking"]) {
    assertEqual(getTopic(id).status, "soon", id);
  }
});
test("registry: activity lookup", () => {
  assertEqual(getActivity("multiplication", "times-tables").name, "Times tables playground");
  assertEqual(getActivity("multiplication", "nope"), undefined);
});
```

- [ ] **Step 2: Add `await import("./routes.test.js");` to `tests/tests.html`, reload** — Expected: FAIL (modules missing).

- [ ] **Step 3: Implement `js/registry.js`**

Division, factors-multiples, fractions, decimals are `status: "soon"` in this plan; Plans 2–3 add their `load` functions and flip them to `"ready"`.

```js
export const registry = [
  {
    id: "multiplication", name: "Multiplication", emoji: "✖️", color: "purple",
    status: "ready", tagline: "Build rectangles, count groups, multiply anything!",
    activities: [
      { id: "area-model", name: "Area model", emoji: "🟪",
        blurb: "Build rectangles and watch numbers grow",
        load: () => import("./activities/multiplication/area-model.js") },
      { id: "times-tables", name: "Times tables playground", emoji: "🎯",
        blurb: "Groups, hops, and sticker packs",
        load: () => import("./activities/multiplication/times-tables.js") },
      { id: "big-numbers", name: "Big numbers by splitting", emoji: "🧩",
        blurb: "Split big ones into easy pieces",
        load: () => import("./activities/multiplication/big-numbers.js") },
    ],
  },
  {
    id: "division", name: "Division", emoji: "➗", color: "teal",
    status: "soon", tagline: "Share fairly, group things, find leftovers",
    activities: [
      { id: "fair-sharing", name: "Fair sharing", emoji: "🍪", blurb: "Everyone gets the same" },
      { id: "remainders", name: "Grouping and remainders", emoji: "🥚", blurb: "Pack the cartons, spot the leftovers" },
      { id: "fact-families", name: "Fact families", emoji: "🔺", blurb: "× and ÷ are best friends" },
    ],
  },
  {
    id: "factors-multiples", name: "Factors and multiples", emoji: "🧱", color: "pink",
    status: "soon", tagline: "Rectangles, patterns, and number hops",
    activities: [
      { id: "factor-rectangles", name: "Factor rectangles", emoji: "🧁", blurb: "Every way to arrange the tiles" },
      { id: "multiples-hopscotch", name: "Multiples hopscotch", emoji: "🐇", blurb: "Hop the number chart in jumps" },
    ],
  },
  {
    id: "fractions", name: "Fractions", emoji: "🍕", color: "coral",
    status: "soon", tagline: "Fair shares and pizza math",
    activities: [
      { id: "what-is-a-fraction", name: "What is a fraction?", emoji: "🍕", blurb: "Cut it up and name the pieces" },
      { id: "equivalent", name: "Equivalent fractions", emoji: "🥪", blurb: "Different cuts, same amount" },
      { id: "comparing", name: "Comparing fractions", emoji: "⚖️", blurb: "Which is bigger?" },
    ],
  },
  {
    id: "decimals", name: "Decimals and place value", emoji: "🪙", color: "amber",
    status: "soon", tagline: "Blocks, number lines, and money",
    activities: [
      { id: "place-value", name: "Place-value builder", emoji: "🔢", blurb: "Hundreds, tens, and ones" },
      { id: "number-line-zoom", name: "Zoom the number line", emoji: "🔍", blurb: "Find the numbers between numbers" },
      { id: "money", name: "Money math", emoji: "💰", blurb: "Coins, bills, and decimal points" },
    ],
  },
  { id: "geometry", name: "Geometry", emoji: "📐", color: "gray", status: "soon", tagline: "", activities: [] },
  { id: "measurement", name: "Measurement", emoji: "📏", color: "gray", status: "soon", tagline: "", activities: [] },
  { id: "data-graphs", name: "Data and graphs", emoji: "📊", color: "gray", status: "soon", tagline: "", activities: [] },
  { id: "algebra-thinking", name: "Algebra thinking", emoji: "🤔", color: "gray", status: "soon", tagline: "", activities: [] },
];

export const getTopic = (id) => registry.find((t) => t.id === id);
export const getActivity = (topicId, activityId) =>
  getTopic(topicId)?.activities.find((a) => a.id === activityId);
```

- [ ] **Step 4: Implement `parseRoute` in `js/main.js`**

```js
export function parseRoute(hash) {
  const parts = (hash || "").replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts.length === 0) return { page: "home" };
  if (parts[0] === "topic" && parts[1]) return { page: "topic", topicId: parts[1] };
  if (parts[0] === "learn" && parts[1] && parts[2]) {
    return { page: "learn", topicId: parts[1], activityId: parts[2] };
  }
  if (parts[0] === "grown-ups") return { page: "dashboard" };
  return { page: "home" };
}
```

Note: `registry.js` imports activity modules lazily, so the missing activity files don't break the tests page — `load()` is never called there. `main.js` currently has no boot code, so importing it from tests is side-effect-free; Task 5 adds boot guarded behind `document.querySelector("#app")`, which the tests page doesn't have.

- [ ] **Step 5: Reload tests page** — Expected: all green (37 tests).

- [ ] **Step 6: Commit**

```bash
git add js/registry.js js/main.js tests/routes.test.js tests/tests.html
git commit -m "feat: add topic registry and hash route parsing"
```

---

### Task 5: App shell, theme, header, home and topic pages

**Files:**
- Create: `index.html` (replaces old animator page — old markup is preserved in git history and gets ported in Task 8)
- Create: `css/theme.css`
- Create: `css/components.css`
- Create: `js/ui.js`
- Modify: `js/main.js` (add boot, render loop, home/topic views)
- Delete: nothing yet (old `app.js`/`styles.css` are deleted in Task 8 after the port)

**Interfaces:**
- Consumes: `registry`, `getTopic` (Task 4); `store`, `starsFor` (Task 2); `parseRoute` (Task 4).
- Produces from `js/ui.js`:
  - `headerHTML()` → string (site header with mascot, total stars, mute button, grown-ups link)
  - `wireHeader(root)` — attaches mute-toggle listener
  - `mascotSVG(mood)` → string; mood ∈ `"happy" | "oops" | "wow"`
  - `starRowHTML(earned, total)` → string of ⭐/☆ spans
  - `totalStars()` → number (sum over all ready activities)
- Produces from `js/main.js`: boot + `render()` wired to `hashchange`; exports stay test-importable.

- [ ] **Step 1: Write `index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Math Quest — play with numbers!</title>
    <link rel="stylesheet" href="./css/theme.css" />
    <link rel="stylesheet" href="./css/components.css" />
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="./js/main.js"></script>
  </body>
</html>
```

- [ ] **Step 2: Write `css/theme.css`**

```css
:root {
  --font: "Comic Sans MS", "Chalkboard SE", "Comic Neue", ui-rounded, system-ui, sans-serif;
  --page: #fff8ef;
  --card: #ffffff;
  --ink: #3b3355;
  --ink-soft: #7a7391;
  --line: #f0e7d8;
  --radius: 20px;
  --purple: #7c5ce0; --purple-soft: #efeafd; --purple-deep: #4a3799;
  --teal: #10a37f; --teal-soft: #e0f5ee; --teal-deep: #06614a;
  --coral: #f0653a; --coral-soft: #fdece5; --coral-deep: #a53c1b;
  --pink: #e85d8a; --pink-soft: #fce9f0; --pink-deep: #a03156;
  --amber: #f5a623; --amber-soft: #fdf3df; --amber-deep: #96600a;
  --gray: #b4b2a9; --gray-soft: #f4f2ec; --gray-deep: #6b6a63;
  --green: #3fb950; --green-soft: #e6f6e9;
  --red: #e5534b; --red-soft: #fdebea;
}
* { box-sizing: border-box; }
body {
  margin: 0; background: var(--page); color: var(--ink);
  font-family: var(--font); font-size: 17px; line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
h1, h2, h3 { line-height: 1.2; margin: 0; }
button {
  font-family: var(--font); font-size: 1rem; color: var(--ink);
  border: 2px solid var(--line); border-radius: 14px; background: var(--card);
  padding: 0.5rem 1.1rem; cursor: pointer; transition: transform 0.08s ease;
}
button:hover { transform: scale(1.04); }
button:active { transform: scale(0.97); }
a { color: inherit; text-decoration: none; }
input[type="number"], input[type="text"] {
  font-family: var(--font); font-size: 1.1rem; color: var(--ink);
  border: 2px solid var(--line); border-radius: 12px; padding: 0.45rem 0.7rem; width: 6.5rem;
}
.t-purple { --topic: var(--purple); --topic-soft: var(--purple-soft); --topic-deep: var(--purple-deep); }
.t-teal { --topic: var(--teal); --topic-soft: var(--teal-soft); --topic-deep: var(--teal-deep); }
.t-coral { --topic: var(--coral); --topic-soft: var(--coral-soft); --topic-deep: var(--coral-deep); }
.t-pink { --topic: var(--pink); --topic-soft: var(--pink-soft); --topic-deep: var(--pink-deep); }
.t-amber { --topic: var(--amber); --topic-soft: var(--amber-soft); --topic-deep: var(--amber-deep); }
.t-gray { --topic: var(--gray); --topic-soft: var(--gray-soft); --topic-deep: var(--gray-deep); }
```

- [ ] **Step 3: Write `css/components.css`**

```css
.shell { max-width: 1080px; margin: 0 auto; padding: 1.2rem 1.5rem 3rem; }

.site-header {
  display: flex; align-items: center; justify-content: space-between;
  gap: 1rem; margin-bottom: 1.6rem;
}
.site-header .brand { display: flex; align-items: center; gap: 0.7rem; }
.site-header .brand .mascot { width: 52px; height: 52px; }
.site-header .brand h1 { font-size: 1.5rem; }
.site-header .brand p { margin: 0; color: var(--ink-soft); font-size: 0.9rem; }
.site-header .tools { display: flex; align-items: center; gap: 0.6rem; }
.star-pill {
  background: var(--amber-soft); color: var(--amber-deep);
  border-radius: 999px; padding: 0.35rem 0.9rem; font-weight: bold;
}
.ghost-btn { border-color: transparent; background: transparent; color: var(--ink-soft); font-size: 0.9rem; }

.topic-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 1rem; }
.topic-card {
  display: block; background: var(--card); border: 3px solid var(--topic-soft);
  border-radius: var(--radius); padding: 1.1rem; transition: transform 0.12s ease;
}
.topic-card:hover { transform: translateY(-4px) rotate(-0.5deg); border-color: var(--topic); }
.topic-card .emoji {
  display: inline-flex; width: 52px; height: 52px; border-radius: 16px;
  background: var(--topic-soft); font-size: 1.7rem; align-items: center; justify-content: center;
}
.topic-card h2 { font-size: 1.15rem; margin: 0.6rem 0 0.1rem; }
.topic-card .blurb { color: var(--ink-soft); font-size: 0.85rem; margin: 0 0 0.7rem; }
.topic-card .bar { height: 10px; border-radius: 999px; background: var(--topic-soft); overflow: hidden; }
.topic-card .bar > div { height: 100%; border-radius: 999px; background: var(--topic); }
.topic-card .stars-line { color: var(--topic-deep); font-size: 0.85rem; margin-top: 0.4rem; }
.topic-card.soon { opacity: 0.6; border-style: dashed; pointer-events: none; }
.soon-badge {
  display: inline-block; background: var(--gray-soft); color: var(--gray-deep);
  font-size: 0.75rem; border-radius: 999px; padding: 0.15rem 0.7rem; margin-top: 0.4rem;
}

.page-title { display: flex; align-items: center; gap: 0.8rem; margin-bottom: 1.2rem; }
.back-btn { font-size: 0.9rem; }
.activity-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 1rem; }
.activity-card {
  background: var(--card); border: 3px solid var(--topic-soft); border-radius: var(--radius);
  padding: 1.1rem; display: flex; flex-direction: column; gap: 0.5rem;
}
.activity-card .go-btn {
  align-self: flex-start; background: var(--topic); border-color: var(--topic);
  color: white; font-weight: bold; padding: 0.45rem 1.4rem;
}
.stars { letter-spacing: 2px; }

.learn-header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; margin-bottom: 1rem; }
.mode-toggle { display: inline-flex; border: 2px solid var(--topic-soft); border-radius: 999px; overflow: hidden; }
.mode-toggle button { border: none; border-radius: 0; padding: 0.4rem 1.3rem; background: transparent; }
.mode-toggle button.active { background: var(--topic-soft); color: var(--topic-deep); font-weight: bold; }
.stage { background: var(--card); border: 3px solid var(--topic-soft); border-radius: var(--radius); padding: 1.4rem; }

.chip-row { display: grid; grid-template-columns: 1fr 1fr; gap: 0.9rem; margin-top: 1rem; }
.chip { border-radius: 16px; padding: 0.8rem 1rem; font-size: 0.92rem; }
.chip .chip-label { font-weight: bold; display: block; margin-bottom: 0.2rem; }
.chip.try { background: var(--amber-soft); color: var(--amber-deep); }
.chip.life { background: var(--teal-soft); color: var(--teal-deep); }
@media (max-width: 640px) { .chip-row { grid-template-columns: 1fr; } }

.quiz-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 0.8rem; }
.quiz-dots { display: flex; gap: 5px; }
.quiz-dots span { width: 12px; height: 12px; border-radius: 50%; background: var(--page); border: 2px solid var(--line); }
.quiz-dots span.hit { background: var(--green); border-color: var(--green); }
.quiz-dots span.miss { background: var(--amber); border-color: var(--amber); }
.quiz-prompt { text-align: center; font-size: 1.45rem; margin: 0.6rem 0 1rem; }
.quiz-visual { display: flex; justify-content: center; margin-bottom: 1rem; }
.quiz-choices { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 0.8rem; max-width: 560px; margin: 0 auto; }
.quiz-choices button { font-size: 1.3rem; padding: 0.9rem; border-width: 3px; }
.quiz-choices button.picked-right { background: var(--green-soft); border-color: var(--green); }
.quiz-choices button.picked-wrong { background: var(--red-soft); border-color: var(--red); animation: shake 0.3s; }
.quiz-numeric { display: flex; gap: 0.7rem; justify-content: center; align-items: center; }
.quiz-numeric input { font-size: 1.4rem; width: 9rem; text-align: center; }
.check-btn { background: var(--topic, var(--purple)); border-color: transparent; color: white; font-weight: bold; }
.feedback {
  display: flex; align-items: center; justify-content: center; gap: 0.6rem;
  margin: 1rem auto 0; max-width: 560px; border-radius: 16px; padding: 0.7rem 1rem;
  font-weight: bold; min-height: 3.2rem;
}
.feedback.good { background: var(--green-soft); color: #1c7a2e; }
.feedback.think { background: var(--amber-soft); color: var(--amber-deep); }
.feedback .mascot { width: 40px; height: 40px; flex: none; }
@keyframes shake { 25% { translate: -6px 0; } 75% { translate: 6px 0; } }

.round-end { text-align: center; padding: 1.5rem 0; }
.round-end .big-stars { font-size: 3rem; letter-spacing: 6px; }
.round-end h2 { font-size: 1.6rem; margin: 0.5rem 0; }
.round-end .actions { display: flex; gap: 0.8rem; justify-content: center; margin-top: 1.2rem; }

.confetti-zone { position: relative; overflow: visible; }
.confetti {
  position: absolute; top: -10px; width: 10px; height: 14px; border-radius: 3px;
  animation: fall 1.3s ease-in forwards; pointer-events: none;
}
@keyframes fall {
  to { transform: translateY(220px) rotate(540deg); opacity: 0; }
}

.dash-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 0.9rem; margin-bottom: 1rem; }
.metric { background: var(--card); border-radius: 16px; padding: 0.9rem 1.1rem; border: 2px solid var(--line); }
.metric .label { color: var(--ink-soft); font-size: 0.8rem; }
.metric .value { font-size: 1.6rem; font-weight: bold; }
.dash-chart { background: var(--card); border: 2px solid var(--line); border-radius: 16px; padding: 1rem; margin-bottom: 1rem; }
.dash-chart .bars { display: flex; align-items: flex-end; gap: 6px; height: 80px; }
.dash-chart .bars div { flex: 1; background: var(--purple-soft); border-radius: 4px 4px 0 0; min-height: 2px; }
.dash-chart .bars div.today { background: var(--purple); }
.dash-topics { background: var(--card); border: 2px solid var(--line); border-radius: 16px; margin-bottom: 1rem; }
.dash-topics details { border-bottom: 2px solid var(--line); }
.dash-topics details:last-child { border-bottom: none; }
.dash-topics summary {
  display: flex; align-items: center; gap: 0.7rem; padding: 0.8rem 1.1rem;
  cursor: pointer; list-style: none; flex-wrap: wrap;
}
.dash-topics summary::-webkit-details-marker { display: none; }
.dash-topics .row-stats { margin-left: auto; display: flex; gap: 1.1rem; font-size: 0.88rem; color: var(--ink-soft); }
.dash-topics .detail { padding: 0 1.1rem 0.9rem 3rem; font-size: 0.9rem; color: var(--ink-soft); }
.help-flag { background: var(--red-soft); color: #8a2822; font-size: 0.75rem; border-radius: 999px; padding: 0.15rem 0.7rem; }
.dash-actions { display: flex; gap: 0.7rem; flex-wrap: wrap; }
.danger-btn { color: #a32d2d; border-color: var(--red-soft); }

.mascot-float { position: relative; display: inline-block; animation: bob 2.4s ease-in-out infinite; }
@keyframes bob { 50% { translate: 0 -5px; } }
```

- [ ] **Step 4: Write `js/ui.js`**

```js
import { registry } from "./registry.js";
import { store, starsFor } from "./store.js";

export function mascotSVG(mood = "happy") {
  const mouths = {
    happy: `<path d="M40 74 Q60 92 80 74" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    oops: `<path d="M44 84 Q60 72 76 84" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    wow: `<ellipse cx="60" cy="80" rx="9" ry="12" fill="#fff"/>`,
  };
  return `<svg class="mascot" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sum the mascot">
    <circle cx="60" cy="62" r="50" fill="#7c5ce0"/>
    <circle cx="42" cy="48" r="11" fill="#fff"/><circle cx="78" cy="48" r="11" fill="#fff"/>
    <circle cx="44" cy="50" r="5" fill="#3b3355"/><circle cx="80" cy="50" r="5" fill="#3b3355"/>
    ${mouths[mood] ?? mouths.happy}
  </svg>`;
}

export function totalStars() {
  let total = 0;
  for (const topic of registry) {
    if (topic.status !== "ready") continue;
    for (const act of topic.activities) {
      total += starsFor(store.getActivity(`${topic.id}/${act.id}`));
    }
  }
  return total;
}

export function starRowHTML(earned, total = 3) {
  return `<span class="stars" aria-label="${earned} of ${total} stars">${"⭐".repeat(earned)}${"☆".repeat(total - earned)}</span>`;
}

export function headerHTML() {
  const muted = store.getSetting("muted");
  return `<header class="site-header">
    <a class="brand" href="#/">
      <span class="mascot-float">${mascotSVG("happy")}</span>
      <span><h1>Math Quest</h1><p>Ready to play with numbers?</p></span>
    </a>
    <div class="tools">
      <span class="star-pill">⭐ ${totalStars()}</span>
      <button class="ghost-btn" id="muteBtn" aria-label="${muted ? "Turn sound on" : "Turn sound off"}">${muted ? "🔇" : "🔊"}</button>
      <a class="ghost-btn" href="#/grown-ups">Grown-ups</a>
    </div>
  </header>`;
}

export function wireHeader(root) {
  root.querySelector("#muteBtn")?.addEventListener("click", (e) => {
    const muted = !store.getSetting("muted");
    store.setSetting("muted", muted);
    e.currentTarget.textContent = muted ? "🔇" : "🔊";
    e.currentTarget.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
  });
}
```

- [ ] **Step 5: Add boot + home/topic views to `js/main.js`** (keep the exported `parseRoute`; the `import` lines below go at the top of the file, the rest below `parseRoute`)

```js
import { registry, getTopic, getActivity } from "./registry.js";
import { store, starsFor } from "./store.js";
import { headerHTML, wireHeader, starRowHTML } from "./ui.js";

let activeCleanup = null;

function setCleanup(fn) {
  activeCleanup = typeof fn === "function" ? fn : null;
}

function topicStars(topic) {
  return topic.activities.reduce(
    (sum, act) => sum + starsFor(store.getActivity(`${topic.id}/${act.id}`)), 0);
}

function renderHome(app) {
  const cards = registry.map((topic) => {
    if (topic.status !== "ready") {
      return `<div class="topic-card soon t-${topic.color}">
        <span class="emoji">${topic.emoji}</span>
        <h2>${topic.name}</h2>
        <span class="soon-badge">Coming soon</span>
      </div>`;
    }
    const earned = topicStars(topic);
    const max = topic.activities.length * 3;
    const pct = max === 0 ? 0 : Math.round((100 * earned) / max);
    return `<a class="topic-card t-${topic.color}" href="#/topic/${topic.id}">
      <span class="emoji">${topic.emoji}</span>
      <h2>${topic.name}</h2>
      <p class="blurb">${topic.tagline}</p>
      <div class="bar"><div style="width:${pct}%"></div></div>
      <p class="stars-line">⭐ ${earned} of ${max} stars</p>
    </a>`;
  }).join("");
  app.innerHTML = `<div class="shell">${headerHTML()}<div class="topic-grid">${cards}</div></div>`;
  wireHeader(app);
}

function renderTopic(app, topic) {
  const cards = topic.activities.map((act) => {
    const earned = starsFor(store.getActivity(`${topic.id}/${act.id}`));
    return `<div class="activity-card">
      <div><span class="emoji">${act.emoji}</span> ${starRowHTML(earned)}</div>
      <h2>${act.name}</h2>
      <p class="blurb">${act.blurb}</p>
      <a class="go-btn" href="#/learn/${topic.id}/${act.id}">Play!</a>
    </div>`;
  }).join("");
  app.innerHTML = `<div class="shell t-${topic.color}">${headerHTML()}
    <div class="page-title">
      <a class="back-btn" href="#/"><button class="back-btn">← Home</button></a>
      <h1>${topic.emoji} ${topic.name}</h1>
    </div>
    <div class="activity-grid">${cards}</div>
  </div>`;
  wireHeader(app);
}

async function render() {
  const app = document.querySelector("#app");
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
  const route = parseRoute(location.hash);
  if (route.page === "topic") {
    const topic = getTopic(route.topicId);
    if (topic && topic.status === "ready") return renderTopic(app, topic);
  }
  if (route.page === "learn") {
    const topic = getTopic(route.topicId);
    const act = getActivity(route.topicId, route.activityId);
    if (topic && act && act.load) {
      const { renderLearn } = await import("./learn.js");
      return setCleanup(await renderLearn(app, topic, act));
    }
  }
  if (route.page === "dashboard") {
    const { renderDashboard } = await import("./dashboard.js");
    return renderDashboard(app);
  }
  renderHome(app);
}

const appRoot = document.querySelector("#app");
if (appRoot) {
  window.addEventListener("hashchange", render);
  render();
}
```

Note: `js/learn.js` and `js/dashboard.js` don't exist yet — they're dynamic imports reached only by those routes, so home and topic pages work now. (Learn view lands in Task 7, dashboard in Task 10. `js/learn.js` is a small addition to the spec's file list: the learn view is big enough to deserve its own module instead of bloating `main.js`.)

- [ ] **Step 6: Verify in browser**

Open `http://localhost:8000/`:
- Home shows header (mascot, ⭐ 0, mute button, Grown-ups) and 9 topic cards: Multiplication colored/clickable; other 8 grayed "Coming soon".
- Click Multiplication → topic page with 3 activity cards, each ☆☆☆ and a Play! button.
- Click mute button → icon toggles; reload → state persists.
- `#/banana` → home. Tests page still all green.

- [ ] **Step 7: Commit**

```bash
git add index.html css/ js/ui.js js/main.js
git commit -m "feat: add app shell, kid theme, home and topic pages"
```

---

### Task 6: Times tables activity module

**Files:**
- Create: `js/activities/multiplication/times-tables.js`
- Create: `tests/generators.test.js`
- Modify: `tests/tests.html` (add import)

**Interfaces:**
- Consumes: `randInt`, `shuffle` from `js/quiz.js`.
- Produces (the activity-module contract all activities follow):
  - `mountPlay(container, ctx)` → cleanup function. `ctx = { topic, activity }` (registry objects).
  - `generateQuestion(prev)` → question `{type:"choice", prompt, choices:[{label, correct}], hint}` or `{type:"numeric", prompt, answer, hint}`. Must not repeat `prev.prompt`.

- [ ] **Step 1: Write failing generator tests in `tests/generators.test.js`**

```js
import { test, assert, assertEqual } from "./run.js";
import * as timesTables from "../js/activities/multiplication/times-tables.js";

export function checkGenerator(name, generateQuestion, checkAnswer) {
  test(`${name}: 100 questions have valid shape and correct answers`, () => {
    let prev = null;
    for (let i = 0; i < 100; i++) {
      const q = generateQuestion(prev);
      assert(q.prompt.length > 0, "prompt required");
      assert(q.hint.length > 0, "hint required");
      if (q.type === "choice") {
        assert(q.choices.length >= 3, "at least 3 choices");
        assertEqual(q.choices.filter((c) => c.correct).length, 1, "exactly one correct");
        const labels = q.choices.map((c) => c.label);
        assertEqual(new Set(labels).size, labels.length, "choices must be unique");
      } else {
        assertEqual(q.type, "numeric");
        assert(Number.isFinite(q.answer), "numeric answer required");
      }
      checkAnswer(q);
      if (prev) assert(q.prompt !== prev.prompt, "no immediate repeats");
      prev = q;
    }
  });
}

function productFromPrompt(q) {
  const m = q.prompt.match(/(\d+)\s*×\s*(\d+)/);
  assert(m, `prompt should contain a × b: ${q.prompt}`);
  return Number(m[1]) * Number(m[2]);
}

checkGenerator("times-tables", timesTables.generateQuestion, (q) => {
  const product = productFromPrompt(q);
  const correct = Number(q.choices.find((c) => c.correct).label);
  assertEqual(correct, product);
  const m = q.prompt.match(/(\d+)\s*×\s*(\d+)/);
  assert(Number(m[1]) >= 2 && Number(m[1]) <= 9, "a in 2..9");
  assert(Number(m[2]) >= 2 && Number(m[2]) <= 9, "b in 2..9");
});
```

`checkGenerator` is exported for reuse — Tasks 8–9 (and Plans 2–3) import it for their generators.

- [ ] **Step 2: Add `await import("./generators.test.js");` to `tests/tests.html`, reload** — Expected: FAIL (module missing).

- [ ] **Step 3: Implement `js/activities/multiplication/times-tables.js`**

```js
import { randInt, shuffle } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const prompt = `What is ${a} × ${b}?`;
    if (prev && prev.prompt === prompt) continue;
    const correct = a * b;
    const wrongs = new Set();
    for (const w of [correct + b, correct - b, correct + a, (a + 1) * b, a * (b + 1), correct + 1]) {
      if (w > 0 && w !== correct) wrongs.add(w);
      if (wrongs.size === 3) break;
    }
    const skip = Array.from({ length: a }, (_, i) => (i + 1) * b).join(", ");
    return {
      type: "choice",
      prompt,
      choices: shuffle([
        { label: String(correct), correct: true },
        ...[...wrongs].map((w) => ({ label: String(w), correct: false })),
      ]),
      hint: `Count by ${b}s: ${skip}`,
    };
  }
  return {
    type: "choice", prompt: "What is 2 × 2?", hint: "Count by 2s: 2, 4",
    choices: [{ label: "4", correct: true }, { label: "6", correct: false }, { label: "2", correct: false }],
  };
}

export function mountPlay(container) {
  let groups = 4;
  let perGroup = 6;

  container.innerHTML = `
    <p class="quiz-prompt" id="ttReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>Groups <button data-t="g" data-d="-1">−</button> <b id="ttG"></b> <button data-t="g" data-d="1">+</button></label>
      <label>In each <button data-t="p" data-d="-1">−</button> <b id="ttP"></b> <button data-t="p" data-d="1">+</button></label>
    </div>
    <div id="ttGroups" style="display:flex; flex-wrap:wrap; gap:0.8rem; justify-content:center; margin-bottom:1rem;"></div>
    <p style="text-align:center; color:var(--ink-soft);" id="ttSkip"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Can you find two different ways to make 24?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Sticker packs! 4 packs with 6 stickers each — how many stickers altogether?</div>
    </div>`;

  const draw = () => {
    container.querySelector("#ttG").textContent = groups;
    container.querySelector("#ttP").textContent = perGroup;
    container.querySelector("#ttReadout").textContent =
      `${groups} groups of ${perGroup} = ${groups * perGroup}`;
    container.querySelector("#ttSkip").textContent =
      "Skip count: " + Array.from({ length: groups }, (_, i) => (i + 1) * perGroup).join(" → ");
    container.querySelector("#ttGroups").innerHTML = Array.from({ length: groups }, () =>
      `<div style="background:var(--topic-soft); border-radius:14px; padding:8px; display:grid;
        grid-template-columns: repeat(${Math.min(perGroup, 5)}, 16px); gap:5px;">
        ${`<span style="width:16px;height:16px;border-radius:50%;background:var(--topic);"></span>`.repeat(perGroup)}
      </div>`
    ).join("");
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "g") groups = Math.min(10, Math.max(1, groups + delta));
    else perGroup = Math.min(10, Math.max(1, perGroup + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 4: Reload tests page** — Expected: all green (38 tests). The Play view can't be reached yet (learn view lands in Task 7) — that's expected.

- [ ] **Step 5: Commit**

```bash
git add js/activities/multiplication/times-tables.js tests/generators.test.js tests/tests.html
git commit -m "feat: add times tables activity with tested question generator"
```

---

### Task 7: Learn view + practice engine (DOM) + feedback effects

**Files:**
- Create: `js/learn.js`
- Modify: `js/quiz.js` (append DOM practice engine)
- Modify: `js/ui.js` (append confetti + chime)

**Interfaces:**
- Consumes: pure quiz logic (Task 3), store (Task 2), activity contract (Task 6), `mascotSVG`/`headerHTML`/`wireHeader`/`starRowHTML` (Task 5).
- Produces:
  - `js/ui.js`: `confettiBurst(zoneEl)`, `chime(kind)` with kind ∈ `"correct" | "round" | "star" | "oops"` (silent when `store.getSetting("muted")`).
  - `js/quiz.js`: `startPractice(container, { activityKey, generateQuestion, onRoundEnd })` → cleanup function.
  - `js/learn.js`: `renderLearn(app, topic, act)` → cleanup function (used by `render()` in main.js Task 5).

- [ ] **Step 1: Append to `js/ui.js`**

```js
import { store } from "./store.js";  // merge with existing import at top of file

const CONFETTI_COLORS = ["#7c5ce0", "#10a37f", "#f0653a", "#e85d8a", "#f5a623", "#3fb950"];

export function confettiBurst(zone) {
  zone.classList.add("confetti-zone");
  for (let i = 0; i < 24; i++) {
    const bit = document.createElement("span");
    bit.className = "confetti";
    bit.style.left = `${Math.random() * 100}%`;
    bit.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
    bit.style.animationDelay = `${Math.random() * 0.25}s`;
    zone.appendChild(bit);
    setTimeout(() => bit.remove(), 1600);
  }
}

let audioCtx = null;
const CHIMES = {
  correct: [523.25, 659.25, 783.99],
  round: [392, 523.25, 659.25],
  star: [523.25, 659.25, 783.99, 1046.5],
  oops: [233.08, 220],
};

export function chime(kind) {
  if (store.getSetting("muted")) return;
  try {
    audioCtx ??= new (window.AudioContext || window.webkitAudioContext)();
    const freqs = CHIMES[kind] ?? CHIMES.correct;
    freqs.forEach((f, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const t = audioCtx.currentTime + i * 0.09;
      osc.type = "sine";
      osc.frequency.value = f;
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  } catch { /* audio unavailable — stay silent */ }
}
```

- [ ] **Step 2: Append `startPractice` to `js/quiz.js`** (the `import` lines go at the top of the file — quiz.js gains its first imports here; no cycle: `ui.js` does not import `quiz.js`)

```js
import { store, starsFor } from "./store.js";
import { confettiBurst, chime, mascotSVG } from "./ui.js";

const CHEERS = ["Yes!", "You got it!", "Amazing!", "Super!", "Wow, nice one!"];

export function startPractice(container, { activityKey, generateQuestion, onRoundEnd }) {
  let state = newRound();
  let question = null;
  let recorded = false;
  let timer = null;
  let disposed = false;

  function dotsHTML() {
    return Array.from({ length: ROUND_LENGTH }, (_, i) => {
      if (i < state.index) return `<span class="hit"></span>`;
      return `<span></span>`;
    }).join("");
  }

  function feedback(kind, html) {
    const el = container.querySelector("#qfFeedback");
    el.className = `feedback ${kind}`;
    el.innerHTML = `${mascotSVG(kind === "good" ? "happy" : "oops")}<span>${html}</span>`;
  }

  function showQuestion() {
    question = generateQuestion(question);
    recorded = false;
    const answers =
      question.type === "choice"
        ? `<div class="quiz-choices">${question.choices
            .map((c, i) => `<button data-choice="${i}">${c.label}</button>`)
            .join("")}</div>`
        : `<div class="quiz-numeric">
             <input type="number" id="qfInput" inputmode="numeric" aria-label="Your answer" />
             <button class="check-btn" id="qfCheck">Check!</button>
           </div>`;
    container.innerHTML = `
      <div class="quiz-top">
        <span>Question ${state.index + 1} of ${ROUND_LENGTH}</span>
        <div class="quiz-dots">${dotsHTML()}</div>
      </div>
      <p class="quiz-prompt">${question.prompt}</p>
      <div class="quiz-visual" id="qfVisual"></div>
      ${answers}
      <div class="feedback" id="qfFeedback" aria-live="polite"></div>`;
    question.renderVisual?.(container.querySelector("#qfVisual"));
    container.querySelector("#qfInput")?.focus();
  }

  function correctLabel() {
    return question.type === "choice"
      ? question.choices.find((c) => c.correct).label
      : String(question.answer);
  }

  function later(fn, ms) {
    timer = setTimeout(() => { if (!disposed) fn(); }, ms);
  }

  function handleAnswer(isCorrect, pickedBtn) {
    if (!recorded) {
      store.recordAnswer(activityKey, isCorrect);
      recorded = true;
    }
    const result = answer(state, isCorrect);
    state = result.state;
    const ev = result.event;
    if (ev === "correct" || ev === "correct-retry") {
      pickedBtn?.classList.add("picked-right");
      container.querySelectorAll("button").forEach((b) => (b.disabled = true));
      const cheer = CHEERS[randInt(0, CHEERS.length - 1)];
      const streakNote = ev === "correct" && state.streak >= 3 ? ` That's ${state.streak} in a row! 🔥` : "";
      feedback("good", `${cheer}${streakNote}`);
      if (ev === "correct") { chime("correct"); confettiBurst(container); }
      later(next, 1000);
    } else if (ev === "hint") {
      pickedBtn?.classList.add("picked-wrong");
      if (pickedBtn) pickedBtn.disabled = true;
      chime("oops");
      feedback("think", `Almost! Hint: ${question.hint}`);
    } else {
      container.querySelectorAll("button").forEach((b) => (b.disabled = true));
      feedback("think", `The answer is <b>${correctLabel()}</b>. You'll get the next one!`);
      later(next, 1600);
    }
  }

  function next() {
    if (state.done) return roundEnd();
    showQuestion();
  }

  function roundEnd() {
    const before = starsFor(store.getActivity(activityKey));
    store.recordRound(activityKey, state.score);
    const after = starsFor(store.getActivity(activityKey));
    chime(after > before ? "star" : "round");
    const gained = after > before ? `<p>🎉 You earned a new star!</p>` : "";
    container.innerHTML = `<div class="round-end">
      <div class="big-stars">${"⭐".repeat(after)}${"☆".repeat(3 - after)}</div>
      <h2>You scored ${state.score} of ${ROUND_LENGTH}!</h2>
      ${gained}
      <div class="actions">
        <button id="qfAgain" class="check-btn">Play again</button>
        <button id="qfDone">All done</button>
      </div>
    </div>`;
    confettiBurst(container);
    container.querySelector("#qfAgain").addEventListener("click", () => {
      state = newRound();
      showQuestion();
    });
    container.querySelector("#qfDone").addEventListener("click", () => onRoundEnd?.());
  }

  const onClick = (e) => {
    const choiceBtn = e.target.closest("button[data-choice]");
    if (choiceBtn) {
      handleAnswer(question.choices[Number(choiceBtn.dataset.choice)].correct, choiceBtn);
      return;
    }
    if (e.target.closest("#qfCheck")) {
      const input = container.querySelector("#qfInput");
      if (input.value.trim() === "") return;
      handleAnswer(Number(input.value) === question.answer, null);
      input.value = "";
    }
  };
  const onKey = (e) => {
    if (e.key === "Enter" && container.querySelector("#qfInput") === document.activeElement) {
      container.querySelector("#qfCheck")?.click();
    }
  };
  container.addEventListener("click", onClick);
  container.addEventListener("keydown", onKey);
  showQuestion();

  return () => {
    disposed = true;
    clearTimeout(timer);
    container.removeEventListener("click", onClick);
    container.removeEventListener("keydown", onKey);
  };
}
```

- [ ] **Step 3: Write `js/learn.js`**

```js
import { store, starsFor } from "./store.js";
import { headerHTML, wireHeader, starRowHTML } from "./ui.js";
import { startPractice } from "./quiz.js";

export async function renderLearn(app, topic, act) {
  const mod = await act.load();
  const activityKey = `${topic.id}/${act.id}`;
  let stageCleanup = null;

  function shellHTML(mode) {
    const earned = starsFor(store.getActivity(activityKey));
    return `<div class="shell t-${topic.color}">${headerHTML()}
      <div class="learn-header">
        <div class="page-title" style="margin:0;">
          <a href="#/topic/${topic.id}"><button class="back-btn">← ${topic.name}</button></a>
          <h1>${act.emoji} ${act.name}</h1>
          ${starRowHTML(earned)}
        </div>
        <div class="mode-toggle">
          <button data-mode="play" class="${mode === "play" ? "active" : ""}">Play</button>
          <button data-mode="practice" class="${mode === "practice" ? "active" : ""}">Practice</button>
        </div>
      </div>
      <div class="stage" id="stage"></div>
    </div>`;
  }

  function switchMode(mode) {
    stageCleanup?.();
    stageCleanup = null;
    app.innerHTML = shellHTML(mode);
    wireHeader(app);
    app.querySelectorAll(".mode-toggle button").forEach((btn) =>
      btn.addEventListener("click", () => switchMode(btn.dataset.mode)));
    const stage = app.querySelector("#stage");
    if (mode === "play") {
      stageCleanup = mod.mountPlay(stage, { topic, activity: act });
    } else {
      stageCleanup = startPractice(stage, {
        activityKey,
        generateQuestion: mod.generateQuestion,
        onRoundEnd: () => switchMode("play"),
      });
    }
  }

  switchMode("play");
  return () => { stageCleanup?.(); };
}
```

- [ ] **Step 4: Verify in browser**

Open `http://localhost:8000/#/learn/multiplication/times-tables`:
- Play mode: steppers change groups/dots; readout and skip-count update; Try this + Real life chips visible.
- Switch to Practice: question appears with 4 choice buttons.
- Correct answer → green feedback, confetti falls, chime plays (unmute first), auto-advance ~1s.
- Wrong answer → button shakes red, hint shows with skip-count, second try allowed; second wrong reveals answer and advances.
- Streak of 3 shows "3 in a row! 🔥".
- After 10 questions → round-end screen with score, stars, Play again / All done. Star count in header updates; topic page card shows ⭐ after first round.
- Mute button silences chimes. Tests page still all green.

- [ ] **Step 5: Commit**

```bash
git add js/learn.js js/quiz.js js/ui.js
git commit -m "feat: add learn view, practice engine, confetti and chimes"
```

---

### Task 8: Port the area model animator

**Files:**
- Create: `js/activities/multiplication/area-model.js`
- Create: `css/area-model.css`
- Modify: `index.html` (add stylesheet link)
- Modify: `tests/generators.test.js` (add area-model generator checks)
- Delete: `app.js`, `styles.css` (after port verified)

**Interfaces:**
- Consumes: `randInt`, `shuffle` from `js/quiz.js`; `checkGenerator` from `tests/generators.test.js`.
- Produces: standard activity contract — `mountPlay(container, ctx)`, `generateQuestion(prev)`.

- [ ] **Step 1: Create `css/area-model.css` from old `styles.css`**

Copy every rule from `styles.css`, prefixing every selector with `.area-model ` (e.g. `.controls` → `.area-model .controls`; `body` rules → `.area-model`). Then append theme overrides at the bottom:

```css
.area-model { font-family: var(--font); color: var(--ink); background: transparent; padding: 0; }
.area-model .app-shell { background: transparent; box-shadow: none; padding: 0; }
```

(Adjust the exact override selectors to whatever the old stylesheet uses for its page background and shell container — the goal is: no page-level styling leaks, animator sits flat inside `.stage`.)

Add to `index.html` head: `<link rel="stylesheet" href="./css/area-model.css" />`

- [ ] **Step 2: Create `js/activities/multiplication/area-model.js`**

Structure — the old code moves inside `mountPlay` almost unchanged:

```js
import { randInt, shuffle } from "../../quiz.js";

const MARKUP = `
  <!-- Paste the full contents of the old index.html <main class="app-shell">…</main>
       element here, unchanged. -->
`;

export function mountPlay(container) {
  container.innerHTML = `<div class="area-model">${MARKUP}</div>`;
  const root = container.querySelector(".area-model");
  const windowListeners = [];
  const on = (target, type, fn) => {
    target.addEventListener(type, fn);
    if (target === window || target === document) windowListeners.push([target, type, fn]);
  };

  // ── Paste the ENTIRE old app.js body here, with exactly these edits: ──
  // 1. In the `elements` object: every `document.querySelector(...)` and
  //    `document.querySelectorAll(...)` becomes `root.querySelector(...)` /
  //    `root.querySelectorAll(...)`.
  // 2. Every `window.addEventListener(t, f)` or `document.addEventListener(t, f)`
  //    (used by the rectangle-drag logic) becomes `on(window, t, f)` / `on(document, t, f)`.
  // 3. Nothing else changes — all functions, state, and element listeners stay as-is
  //    (element listeners die with the DOM on unmount, so they need no tracking).

  return () => {
    for (const [target, type, fn] of windowListeners) {
      target.removeEventListener(type, fn);
    }
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const a = randInt(12, 18);
    const b = randInt(12, 18);
    const prompt = `What is ${a} × ${b}?`;
    if (prev && prev.prompt === prompt) continue;
    const correct = a * b;
    const wrongs = new Set([correct + 10, correct - 10, correct + b, correct - a]
      .filter((w) => w > 0 && w !== correct));
    const tens = b * 10;
    const rest = (a - 10) * b;
    return {
      type: "choice",
      prompt,
      choices: shuffle([
        { label: String(correct), correct: true },
        ...[...wrongs].slice(0, 3).map((w) => ({ label: String(w), correct: false })),
      ]),
      hint: `Build the rectangle: 10 × ${b} = ${tens}, then ${a - 10} more rows of ${b} = ${rest}. Add them!`,
    };
  }
  return {
    type: "choice", prompt: "What is 12 × 12?",
    hint: "10 × 12 = 120, then 2 more rows of 12 = 24. Add them!",
    choices: [{ label: "144", correct: true }, { label: "124", correct: false }, { label: "142", correct: false }],
  };
}
```

The old animator's own controls (rows/cols inputs, presets, grid/rect modes, prev/next step buttons) are its Play experience. Below the pasted markup, append inside `MARKUP` a chip row consistent with other activities:

```html
<div class="chip-row">
  <div class="chip try"><span class="chip-label">💡 Try this</span>
    Start at 15 × 15, then step to 14 × 16. Which one is bigger?</div>
  <div class="chip life"><span class="chip-label">🌟 Real life</span>
    A classroom has 15 rows with 15 chairs each. One row leaves, one chair joins every row — more seats or fewer?</div>
</div>
```

- [ ] **Step 3: Add generator checks to `tests/generators.test.js`**

```js
import * as areaModel from "../js/activities/multiplication/area-model.js";

checkGenerator("area-model", areaModel.generateQuestion, (q) => {
  const m = q.prompt.match(/(\d+)\s*×\s*(\d+)/);
  const correct = Number(q.choices.find((c) => c.correct).label);
  assertEqual(correct, Number(m[1]) * Number(m[2]));
  assert(Number(m[1]) >= 12 && Number(m[1]) <= 18, "a in 12..18");
});
```

Reload tests page. Expected: all green.

- [ ] **Step 4: Verify the port in browser**

Open `http://localhost:8000/#/learn/multiplication/area-model`:
- Grid renders at 15×15; changing rows/cols updates grid and equations panel.
- Prev/Next steps animate base → target transition.
- Rectangle mode: pieces render; drag and rotate work; Reset pieces works.
- Navigate away (click Home) and back — no console errors, no duplicated listeners (drag still works after several round trips).
- Practice mode asks 2-digit products with split hints.

- [ ] **Step 5: Delete old files and commit**

```bash
git rm app.js styles.css
git add index.html css/area-model.css js/activities/multiplication/area-model.js tests/generators.test.js
git commit -m "feat: port grid animator into area-model activity"
```

---

### Task 9: Big numbers by splitting activity

**Files:**
- Create: `js/activities/multiplication/big-numbers.js`
- Modify: `tests/generators.test.js` (add checks)

**Interfaces:**
- Consumes: `randInt` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as bigNumbers from "../js/activities/multiplication/big-numbers.js";

checkGenerator("big-numbers", bigNumbers.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/(\d+)\s*×\s*(\d+)/);
  assertEqual(q.answer, Number(m[1]) * Number(m[2]));
  assert(Number(m[1]) >= 11 && Number(m[1]) <= 19, "a in 11..19");
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/multiplication/big-numbers.js`**

```js
import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const a = randInt(11, 19);
    const b = Math.random() < 0.5 ? randInt(3, 9) : randInt(11, 19);
    const prompt = `What is ${a} × ${b}?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: a * b,
      hint: `Split it: ${a} × ${b} = 10 × ${b} + ${a - 10} × ${b} = ${10 * b} + ${(a - 10) * b}. Add them!`,
    };
  }
  return { type: "numeric", prompt: "What is 12 × 4?", answer: 48,
    hint: "Split it: 12 × 4 = 10 × 4 + 2 × 4 = 40 + 8. Add them!" };
}

export function mountPlay(container) {
  let a = 14;
  let b = 16;

  container.innerHTML = `
    <p class="quiz-prompt" id="bnEquation"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1.2rem;">
      <label>First number <button data-n="a" data-d="-1">−</button> <b id="bnA"></b> <button data-n="a" data-d="1">+</button></label>
      <label>Second number <button data-n="b" data-d="-1">−</button> <b id="bnB"></b> <button data-n="b" data-d="1">+</button></label>
    </div>
    <div id="bnGrid" style="max-width:460px; margin:0 auto 0.8rem;"></div>
    <p id="bnSum" style="text-align:center; font-size:1.15rem;"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Make 19 × 19. Which of the four pieces is the biggest?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        A stadium section has 14 rows of 16 seats. Count the easy 10×16 block first!</div>
    </div>`;

  const PARTS = [
    { bg: "var(--purple)", fg: "#fff" },
    { bg: "var(--purple-soft)", fg: "var(--purple-deep)" },
    { bg: "var(--amber-soft)", fg: "var(--amber-deep)" },
    { bg: "var(--teal-soft)", fg: "var(--teal-deep)" },
  ];

  const draw = () => {
    const a1 = 10, a2 = a - 10, b1 = Math.min(10, b), b2 = Math.max(0, b - 10);
    container.querySelector("#bnA").textContent = a;
    container.querySelector("#bnB").textContent = b;
    container.querySelector("#bnEquation").textContent = `${a} × ${b} = ${a * b}`;
    const pieces = [
      { rows: a1, cols: b1 }, { rows: a1, cols: b2 },
      { rows: a2, cols: b1 }, { rows: a2, cols: b2 },
    ];
    const cell = (p, i) =>
      p.rows > 0 && p.cols > 0
        ? `<div style="background:${PARTS[i].bg}; color:${PARTS[i].fg}; border-radius:10px;
             display:flex; align-items:center; justify-content:center; font-weight:bold;
             min-height:${p.rows * 9}px;">${p.rows}×${p.cols}=${p.rows * p.cols}</div>`
        : "";
    container.querySelector("#bnGrid").innerHTML = `
      <div style="display:grid; gap:6px;
        grid-template-columns:${b1}fr ${b2 || 0.001}fr;
        grid-template-rows:${a1}fr ${a2 || 0.001}fr;">
        ${pieces.map(cell).join("")}
      </div>`;
    const sums = pieces.filter((p) => p.rows > 0 && p.cols > 0).map((p) => p.rows * p.cols);
    container.querySelector("#bnSum").textContent = `${sums.join(" + ")} = ${a * b}`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-n]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.n === "a") a = Math.min(19, Math.max(11, a + delta));
    else b = Math.min(19, Math.max(3, b + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Reload tests page** — Expected: all green.

- [ ] **Step 4: Verify in browser**

Open `http://localhost:8000/#/learn/multiplication/big-numbers`:
- Steppers move within 11–19 (first) and 3–19 (second); colored split regions resize proportionally; piece labels and sum line stay correct (spot-check 14×16 = 160+96... i.e. `10×16=160` + `4×16=64`, sum `160 + 64 = 224`).
- Practice: numeric input accepts typed answer + Enter key; wrong answer shows split hint.

- [ ] **Step 5: Commit**

```bash
git add js/activities/multiplication/big-numbers.js tests/generators.test.js
git commit -m "feat: add big numbers by splitting activity"
```

---

### Task 10: Parent dashboard

**Files:**
- Create: `js/dashboard.js`

**Interfaces:**
- Consumes: `registry` (Task 4); `store`, `starsFor`, `accuracyFor`, `needsHelp` (Task 2); `headerHTML`, `wireHeader` (Task 5).
- Produces: `renderDashboard(app)` (dynamic-imported by `render()` in main.js).

- [ ] **Step 1: Implement `js/dashboard.js`**

```js
import { registry } from "./registry.js";
import { store, starsFor, accuracyFor, needsHelp } from "./store.js";
import { headerHTML, wireHeader } from "./ui.js";

function lastNDates(n) {
  const out = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const day = new Date(d);
    day.setDate(d.getDate() - i);
    out.push(day.toISOString().slice(0, 10));
  }
  return out;
}

function relativeDay(iso) {
  if (!iso) return "never";
  const today = new Date().toISOString().slice(0, 10);
  if (iso === today) return "today";
  const diff = Math.round((new Date(today) - new Date(iso)) / 86400000);
  if (diff === 1) return "yesterday";
  return `${diff} days ago`;
}

const pct = (x) => (x === null ? "—" : `${Math.round(100 * x)}%`);

export function renderDashboard(app) {
  const progress = store.getProgress();
  const ready = registry.filter((t) => t.status === "ready");

  let starsEarned = 0, starsMax = 0, attempts = 0, correct = 0;
  const topicRows = ready.map((topic) => {
    let tStars = 0, tAttempts = 0, tCorrect = 0, tLast = null;
    const flags = [];
    const detailRows = topic.activities.map((act) => {
      const s = store.getActivity(`${topic.id}/${act.id}`);
      tStars += starsFor(s);
      tAttempts += s.firstTryAttempts;
      tCorrect += s.firstTryCorrect;
      if (s.lastPlayed && (!tLast || s.lastPlayed > tLast)) tLast = s.lastPlayed;
      if (needsHelp(s)) flags.push(act.name);
      return `<p>${act.emoji} ${act.name} — ${"⭐".repeat(starsFor(s)) || "no stars yet"},
        accuracy ${pct(accuracyFor(s))}, ${s.rounds} rounds, last played ${relativeDay(s.lastPlayed)}</p>`;
    }).join("");
    starsEarned += tStars;
    starsMax += topic.activities.length * 3;
    attempts += tAttempts;
    correct += tCorrect;
    const flagHTML = flags.length
      ? `<span class="help-flag">Needs help: ${flags.join(", ")}</span>` : "";
    return `<details>
      <summary>
        <span>${topic.emoji}</span> <b>${topic.name}</b> ${flagHTML}
        <span class="row-stats">
          <span>⭐ ${tStars}/${topic.activities.length * 3}</span>
          <span>${pct(tAttempts ? tCorrect / tAttempts : null)} accuracy</span>
          <span>${relativeDay(tLast)}</span>
        </span>
      </summary>
      <div class="detail">${detailRows}</div>
    </details>`;
  }).join("");

  const days = lastNDates(14);
  const daysPracticed = days.filter((d) => (progress.daily[d] ?? 0) > 0).length;
  const maxDay = Math.max(1, ...days.map((d) => progress.daily[d] ?? 0));
  const bars = days.map((d, i) =>
    `<div title="${d}: ${progress.daily[d] ?? 0} questions"
       class="${i === days.length - 1 ? "today" : ""}"
       style="height:${Math.round((100 * (progress.daily[d] ?? 0)) / maxDay)}%"></div>`).join("");

  app.innerHTML = `<div class="shell">${headerHTML()}
    <div class="page-title">
      <a href="#/"><button class="back-btn">← Back to Math Quest</button></a>
      <h1>Grown-ups corner</h1>
    </div>
    <div class="dash-metrics">
      <div class="metric"><div class="label">Stars earned</div><div class="value">${starsEarned} <small>of ${starsMax}</small></div></div>
      <div class="metric"><div class="label">Questions answered</div><div class="value">${attempts}</div></div>
      <div class="metric"><div class="label">First-try accuracy</div><div class="value">${pct(attempts ? correct / attempts : null)}</div></div>
      <div class="metric"><div class="label">Days practiced</div><div class="value">${daysPracticed} <small>of last 14</small></div></div>
    </div>
    <div class="dash-chart">
      <div class="label" style="color:var(--ink-soft); font-size:0.85rem; margin-bottom:0.5rem;">Questions per day, last 14 days</div>
      <div class="bars">${bars}</div>
    </div>
    <div class="dash-topics">${topicRows}</div>
    <div class="dash-actions">
      <button id="dashExport">⬇️ Export backup</button>
      <button id="dashImport">⬆️ Import backup</button>
      <input type="file" id="dashFile" accept="application/json,.json" hidden />
      <button id="dashReset" class="danger-btn">🗑️ Reset progress</button>
      <span id="dashMsg" style="align-self:center; color:var(--ink-soft); font-size:0.9rem;"></span>
    </div>
  </div>`;
  wireHeader(app);

  const msg = (text) => { app.querySelector("#dashMsg").textContent = text; };

  app.querySelector("#dashExport").addEventListener("click", () => {
    const blob = new Blob([store.exportJSON()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `math-quest-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  app.querySelector("#dashImport").addEventListener("click", () =>
    app.querySelector("#dashFile").click());
  app.querySelector("#dashFile").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      store.importJSON(await file.text());
      renderDashboard(app);
    } catch {
      msg("That file doesn't look like a Math Quest backup. Nothing was changed.");
    }
  });

  app.querySelector("#dashReset").addEventListener("click", () => {
    if (confirm("Delete ALL progress? This cannot be undone.")) {
      store.reset();
      renderDashboard(app);
    }
  });
}
```

- [ ] **Step 2: Verify in browser**

Play a couple of practice rounds first, then open `http://localhost:8000/#/grown-ups`:
- Metrics show real numbers; chart shows today's bar highlighted; hovering a bar shows date + count.
- Multiplication row expands to per-activity lines with stars, accuracy, rounds, last played.
- Export downloads a JSON file; opening it shows the progress data.
- Import of that file works (progress unchanged, page re-renders). Import of a random text file shows the friendly error and changes nothing.
- Reset asks for confirmation; cancel does nothing; confirm zeroes everything (then Import the backup to restore).
- To eyeball the needs-help flag: in DevTools console run
  `JSON.parse(localStorage.getItem("mathquest.progress.v1"))` — then set an activity's `firstTryAttempts` to 30 and `firstTryCorrect` to 10 via `localStorage.setItem`, reload dashboard, confirm the red flag appears naming that activity. Restore afterwards (Import backup).

- [ ] **Step 3: Commit**

```bash
git add js/dashboard.js
git commit -m "feat: add grown-ups dashboard with export, import, reset"
```

---

### Task 11: README + final verification sweep

**Files:**
- Create: `README.md`

**Interfaces:** none — documentation + verification only.

- [ ] **Step 1: Write `README.md`**

```markdown
# Math Quest

A colorful math practice website for kids (grades 3–4). Vanilla HTML/CSS/JS — no build step, no dependencies.

## Run it

    python3 -m http.server 8000

Then open http://localhost:8000/ — that's it.

## For grown-ups

Progress is stored in this browser (localStorage). The **Grown-ups** link in the header shows
stars, accuracy, and daily practice, plus export/import/reset.

## Tests

Open http://localhost:8000/tests/tests.html — all assertions should be green.

## Adding a topic

1. Write one module per activity in `js/activities/<topic>/` exporting
   `mountPlay(container, ctx)` and `generateQuestion(prev)`.
2. Add the topic (or flip its `status` to `"ready"`) in `js/registry.js` with `load` functions.
3. Add generator checks in `tests/generators.test.js` via `checkGenerator(...)`.

Home page, routing, practice engine, stars, and the dashboard pick it up automatically.

## Design docs

- Spec: `docs/superpowers/specs/2026-07-03-math-quest-website-design.md`
- Plans: `docs/superpowers/plans/`
```

- [ ] **Step 2: Full verification sweep**

With the server running, walk every flow once:
1. Tests page: all green.
2. Home: 9 cards, only Multiplication clickable, star totals correct.
3. All three multiplication activities: Play interactions work, Practice rounds complete, stars accumulate (get one activity to 3 stars with a perfect round to see ⭐⭐⭐).
4. Area model: grid + rectangle modes, stepping, dragging — and again after navigating away and back.
5. Dashboard: metrics, chart, breakdown, export → reset → import restores.
6. Unknown routes (`#/nope`, `#/learn/division/fair-sharing`) land safely on home.
7. Resize to ~768px width (tablet): cards reflow, quiz buttons stay big enough to tap.
8. Reload mid-round: round restarts cleanly (accepted behavior — no round persistence in spec).

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: add README with run, test, and add-a-topic instructions"
```

---

## Follow-up plans (not in this document)

- **Plan 2 — Division + Factors and multiples:** 5 activity modules following the Task 6 pattern (module + `checkGenerator` tests + registry `load` + flip `status` to `"ready"`).
- **Plan 3 — Fractions + Decimals and place value:** 6 activity modules, same pattern. After Plan 3, wave one is complete: 14 activities, 42 stars.
