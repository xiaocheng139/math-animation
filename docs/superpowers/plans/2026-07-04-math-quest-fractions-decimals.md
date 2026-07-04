# Math Quest — Fractions + Decimals Implementation Plan (Plan 3)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Fractions topic (3 activities) and Decimals and place value topic (3 activities) fully playable, completing wave one: 14 activities, 42 stars.

**Architecture:** Unchanged — one ES module per activity in `js/activities/<topic>/` exporting `mountPlay(container)` and `generateQuestion(prev)`; registry gains `load` functions and flips topic `status` to `"ready"`. Two engine touchpoints new to this plan: question-level visuals via the existing `renderVisual(el)` hook (quiz.js:91), and decimal numeric answers via the existing `Number(input.value) === question.answer` comparison (quiz.js:170).

**Tech Stack:** HTML + CSS + vanilla JavaScript (ES modules). No dependencies, no build step. Serve with `python3 -m http.server 8000`.

**Spec:** `docs/superpowers/specs/2026-07-03-math-quest-website-design.md`
**Preceding plans:** Plan 1 (platform + multiplication), Plan 2 (division + factors) — both complete; 45 tests green.

## Global Constraints

- Vanilla JS ES modules only. No npm, no build step, no external CDN/fonts/libraries.
- English only. Kid-facing copy short, playful, encouraging; never punishing. Emoji as icons. 2D flat visuals.
- Follow the existing Play-view idiom (`js/activities/division/fair-sharing.js` is the reference): inline styles, `var(--topic)`/`var(--topic-soft)`/`var(--topic-deep)`/`var(--ink-soft)`, `.quiz-prompt` readout, `.chip-row` with `.chip.try`/`.chip.life`, single delegated click listener, cleanup function removes it.
- Activity contract: `generateQuestion(prev)` → `{type:"choice", prompt, choices:[{label, correct}], hint}` (≥3 choices, exactly one correct, unique labels) or `{type:"numeric", prompt, answer, hint}`; optional `renderVisual(el)`; never repeats `prev.prompt`; bounded retry loop (30 tries) with hardcoded fallback that satisfies the same invariants.
- **Decimal answers:** compute with integer arithmetic then one division — e.g. `(10 * a + t + 1) / 10`, `(100 * d + 10 * t + p) / 100` — so the stored double equals `Number("3.7")` / `Number("1.35")` exactly. Never chain float additions (`3.6 + 0.1` breaks equality).
- Every generator gets a `checkGenerator(name, generateQuestion, checkAnswer)` entry in `tests/generators.test.js`; the callback must verify answer correctness by parsing the prompt.
- Tests page `http://localhost:8000/tests/tests.html` must show green. Current count: 45. Each task adds exactly 1 (46, 47, 48, 49, 50, 51).
- Registry: fractions flips to `"ready"` in Task 1; decimals flips in Task 4. Mid-plan accepted state: not-yet-built activity cards in a ready topic route back home until their task lands (all within this plan).
- Commit after every task with the trailer `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.

---

### Task 1: What is a fraction? (+ flip Fractions to ready)

**Files:**
- Create: `js/activities/fractions/what-is-a-fraction.js`
- Modify: `js/registry.js` (fractions topic: `status: "ready"`, add `load` to what-is-a-fraction entry ONLY)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt`, `shuffle` from `js/quiz.js`; `checkGenerator` from tests; `renderVisual(el)` hook already in `js/quiz.js:91`.
- Produces: standard activity contract at `js/activities/fractions/what-is-a-fraction.js`.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

Imports:

```js
import * as whatIsAFraction from "../js/activities/fractions/what-is-a-fraction.js";
```

At the bottom:

```js
checkGenerator("what-is-a-fraction", whatIsAFraction.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  const m = q.prompt.match(/has (\d+) equal pieces\. (\d+) of them are shaded/);
  assert(m, `prompt shape: ${q.prompt}`);
  const pieces = Number(m[1]);
  const shaded = Number(m[2]);
  assert(pieces >= 2 && pieces <= 12, "pieces in 2..12");
  assert(shaded >= 1 && shaded < pieces, "shaded in 1..pieces-1");
  assertEqual(q.choices.find((c) => c.correct).label, `${shaded}/${pieces}`);
  assert(typeof q.renderVisual === "function", "has a visual");
});
```

Reload `http://localhost:8000/tests/tests.html`. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/fractions/what-is-a-fraction.js`**

```js
import { randInt, shuffle } from "../../quiz.js";

function barVisual(pieces, shaded) {
  return (el) => {
    el.innerHTML = `<div style="display:grid; grid-template-columns:repeat(${pieces}, minmax(18px, 44px));
      gap:3px; max-width:420px;">${Array.from({ length: pieces }, (_, i) =>
        `<span style="height:38px; border-radius:8px; background:${
          i < shaded ? "var(--topic, var(--coral))" : "var(--topic-soft, var(--coral-soft))"
        }; border:2px solid var(--topic, var(--coral));"></span>`).join("")}</div>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const pieces = randInt(2, 12);
    const shaded = randInt(1, pieces - 1);
    const prompt = `The chocolate bar has ${pieces} equal pieces. ${shaded} of them are shaded. What fraction is shaded?`;
    if (prev && prev.prompt === prompt) continue;
    const correct = `${shaded}/${pieces}`;
    const wrongs = new Set();
    for (const w of [
      `${pieces}/${shaded}`,
      `${pieces - shaded}/${pieces}`,
      `${shaded}/${pieces + 1}`,
      `${shaded + 1}/${pieces}`,
      `${shaded}/${pieces - 1}`,
    ]) {
      if (w !== correct) wrongs.add(w);
      if (wrongs.size === 3) break;
    }
    if (wrongs.size < 3) continue;
    return {
      type: "choice",
      prompt,
      renderVisual: barVisual(pieces, shaded),
      choices: shuffle([
        { label: correct, correct: true },
        ...[...wrongs].map((w) => ({ label: w, correct: false })),
      ]),
      hint: `Count the shaded pieces (top number), then ALL the pieces (bottom number).`,
    };
  }
  return {
    type: "choice",
    prompt: "The chocolate bar has 4 equal pieces. 3 of them are shaded. What fraction is shaded?",
    renderVisual: barVisual(4, 3),
    hint: "Count the shaded pieces (top number), then ALL the pieces (bottom number).",
    choices: [
      { label: "3/4", correct: true },
      { label: "4/3", correct: false },
      { label: "1/4", correct: false },
      { label: "3/5", correct: false },
    ],
  };
}

export function mountPlay(container) {
  let pieces = 4;
  let shaded = 3;

  container.innerHTML = `
    <p class="quiz-prompt" id="wfReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>Pieces <button data-t="p" data-d="-1">−</button> <b id="wfP"></b> <button data-t="p" data-d="1">+</button></label>
      <label>Shaded <button data-t="s" data-d="-1">−</button> <b id="wfS"></b> <button data-t="s" data-d="1">+</button></label>
    </div>
    <div id="wfBar" style="display:flex; justify-content:center; margin-bottom:0.8rem;"></div>
    <p id="wfNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Shade ALL the pieces. What fraction is that? (Hint: it's the whole bar!)</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Pizza night! 8 slices, you eat 3 — you ate 3/8 of the pizza.</div>
    </div>`;

  const draw = () => {
    shaded = Math.min(shaded, pieces);
    container.querySelector("#wfP").textContent = pieces;
    container.querySelector("#wfS").textContent = shaded;
    container.querySelector("#wfReadout").textContent =
      `${shaded}/${pieces} of the bar is shaded`;
    container.querySelector("#wfBar").innerHTML =
      `<div style="display:grid; grid-template-columns:repeat(${pieces}, minmax(20px, 52px)); gap:4px; width:100%; max-width:520px;">
        ${Array.from({ length: pieces }, (_, i) =>
          `<span style="height:46px; border-radius:9px; background:${
            i < shaded ? "var(--topic)" : "var(--topic-soft)"
          }; border:2px solid var(--topic);"></span>`).join("")}
      </div>`;
    container.querySelector("#wfNote").textContent =
      shaded === pieces ? "The whole bar — that's 1 whole!" :
      pieces === 2 && shaded === 1 ? "One of two pieces — that's a half!" :
      `Top number: pieces you took. Bottom number: pieces in total.`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "p") pieces = Math.min(12, Math.max(2, pieces + delta));
    else shaded = Math.min(pieces, Math.max(0, shaded + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Update `js/registry.js` — fractions topic**

`status: "soon"` → `status: "ready"`; add `load` to what-is-a-fraction ONLY:

```js
      { id: "what-is-a-fraction", name: "What is a fraction?", emoji: "🍕", blurb: "Cut it up and name the pieces",
        load: () => import("./activities/fractions/what-is-a-fraction.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 46 tests passed".

- [ ] **Step 5: Verify in browser**

- Home: Fractions card coral/clickable, "0 of 9 stars".
- `#/learn/fractions/what-is-a-fraction`: pieces/shaded steppers (shaded clamps to pieces, floor 0); whole-bar and half messages appear; readout correct.
- Practice: the shaded-bar visual renders above the choices; answer one question; hint mentions top/bottom numbers.

- [ ] **Step 6: Commit**

```bash
git add js/activities/fractions/what-is-a-fraction.js js/registry.js tests/generators.test.js
git commit -m "feat: add what-is-a-fraction activity, fractions topic goes live"
```

---

### Task 2: Equivalent fractions activity

**Files:**
- Create: `js/activities/fractions/equivalent.js`
- Modify: `js/registry.js` (add `load` to equivalent entry)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract at `js/activities/fractions/equivalent.js`.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as equivalent from "../js/activities/fractions/equivalent.js";
```

```js
checkGenerator("equivalent", equivalent.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/(\d+)\/(\d+) = \?\/(\d+)/);
  assert(m, `prompt shape: ${q.prompt}`);
  const [n, d, target] = m.slice(1).map(Number);
  assertEqual(target % d, 0, "target denominator is a multiple");
  assertEqual(q.answer, n * (target / d));
  assert(n >= 1 && n < d, "proper fraction");
  assert(d >= 2 && d <= 6, "denominator in 2..6");
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/fractions/equivalent.js`**

```js
import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const d = randInt(2, 6);
    const n = randInt(1, d - 1);
    const mult = randInt(2, 4);
    const prompt = `Fill in the missing top number: ${n}/${d} = ?/${d * mult}`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: n * mult,
      hint: `The bottom went from ${d} to ${d * mult} — it was multiplied by ${mult}. Do the same to the top!`,
    };
  }
  return {
    type: "numeric",
    prompt: "Fill in the missing top number: 1/2 = ?/8",
    answer: 4,
    hint: "The bottom went from 2 to 8 — it was multiplied by 4. Do the same to the top!",
  };
}

const WALL_ROWS = [1, 2, 3, 4, 6, 8, 12];

export function mountPlay(container) {
  let n = 1;
  let d = 2;

  container.innerHTML = `
    <p class="quiz-prompt" id="eqReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>Top <button data-t="n" data-d="-1">−</button> <b id="eqN"></b> <button data-t="n" data-d="1">+</button></label>
      <label>Bottom <button data-t="d" data-d="-1">−</button> <b id="eqD"></b> <button data-t="d" data-d="1">+</button></label>
    </div>
    <div id="eqWall" style="max-width:560px; margin:0 auto 0.8rem; display:grid; gap:5px;"></div>
    <p id="eqMatches" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Set 1/2, then find every row that lines up with it. How many matches can you spot?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Half a sandwich cut into 2 big or 4 small pieces — same sandwich, different cuts!</div>
    </div>`;

  const draw = () => {
    container.querySelector("#eqN").textContent = n;
    container.querySelector("#eqD").textContent = d;
    container.querySelector("#eqReadout").textContent = `Where does ${n}/${d} line up?`;
    const matches = [];
    container.querySelector("#eqWall").innerHTML = WALL_ROWS.map((den) => {
      const exact = (n * den) % d === 0;
      const fill = exact ? (n * den) / d : 0;
      if (exact && den !== d && fill >= 1) matches.push(`${fill}/${den}`);
      return `<div style="display:grid; grid-template-columns:repeat(${den}, 1fr); gap:3px;">
        ${Array.from({ length: den }, (_, i) =>
          `<span style="height:30px; border-radius:7px; border:2px solid var(--topic);
            display:flex; align-items:center; justify-content:center; font-size:0.72rem; font-weight:bold;
            background:${exact && i < fill ? "var(--topic)" : "var(--topic-soft)"};
            color:${exact && i < fill ? "#fff" : "var(--topic-deep)"};">1/${den}</span>`).join("")}
      </div>`;
    }).join("");
    container.querySelector("#eqMatches").textContent = matches.length
      ? `${n}/${d} = ${matches.join(" = ")} — all the same amount!`
      : `No other row lines up exactly with ${n}/${d} on this wall.`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "n") n = Math.min(d, Math.max(1, n + delta));
    else { d = Math.min(12, Math.max(2, d + delta)); n = Math.min(n, d); }
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Add `load` to the equivalent entry in `js/registry.js`**

```js
      { id: "equivalent", name: "Equivalent fractions", emoji: "🥪", blurb: "Different cuts, same amount",
        load: () => import("./activities/fractions/equivalent.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 47 tests passed".

- [ ] **Step 5: Verify in browser**

- `#/learn/fractions/equivalent`: wall shows rows 1,2,3,4,6,8,12; setting 1/2 highlights 2/4, 3/6, 4/8, 6/12 and lists them; setting 1/5-like impossible values isn't possible (bottom clamps 2–12 within wall rows — e.g. 5 shows "No other row lines up" for 1/5); top clamps to bottom.
- Practice: numeric fill-in questions; hint names the multiplier.

- [ ] **Step 6: Commit**

```bash
git add js/activities/fractions/equivalent.js js/registry.js tests/generators.test.js
git commit -m "feat: add equivalent fractions activity"
```

---

### Task 3: Comparing fractions activity (Fractions complete)

**Files:**
- Create: `js/activities/fractions/comparing.js`
- Modify: `js/registry.js` (add `load` to comparing entry)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt`, `shuffle` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract at `js/activities/fractions/comparing.js`.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as comparing from "../js/activities/fractions/comparing.js";
```

```js
checkGenerator("comparing", comparing.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  assert(/Which fraction is the biggest\?/.test(q.prompt), `prompt shape: ${q.prompt}`);
  const value = (label) => {
    const [num, den] = label.split("/").map(Number);
    return num / den;
  };
  const correct = q.choices.find((c) => c.correct);
  for (const c of q.choices) {
    if (!c.correct) assert(value(c.label) < value(correct.label),
      `${correct.label} must beat ${c.label}`);
  }
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/fractions/comparing.js`**

```js
import { randInt, shuffle } from "../../quiz.js";

function randomFraction() {
  const den = randInt(2, 10);
  return { num: randInt(1, den - 1), den };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 60; tries++) {
    const fractions = [randomFraction(), randomFraction(), randomFraction()];
    const labels = fractions.map((f) => `${f.num}/${f.den}`);
    if (new Set(labels).size !== 3) continue;
    const values = fractions.map((f) => f.num / f.den);
    if (new Set(values).size !== 3) continue;
    const prompt = `Which fraction is the biggest? (${labels.join(" or ")})`;
    if (prev && prev.prompt === prompt) continue;
    const max = Math.max(...values);
    return {
      type: "choice",
      prompt,
      choices: shuffle(fractions.map((f, i) => ({
        label: labels[i],
        correct: values[i] === max,
      }))),
      hint: `Picture each one as a chocolate bar. Which bar is filled the furthest?`,
    };
  }
  return {
    type: "choice",
    prompt: "Which fraction is the biggest? (3/4 or 2/3 or 1/2)",
    hint: "Picture each one as a chocolate bar. Which bar is filled the furthest?",
    choices: [
      { label: "3/4", correct: true },
      { label: "2/3", correct: false },
      { label: "1/2", correct: false },
    ],
  };
}

export function mountPlay(container) {
  let a = { num: 3, den: 4 };
  let b = { num: 2, den: 3 };

  container.innerHTML = `
    <p class="quiz-prompt" id="cpReadout"></p>
    <div id="cpBars" style="max-width:520px; margin:0 auto 1rem; display:grid; gap:1rem;"></div>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Can you make the two bars EXACTLY equal with different bottom numbers?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        You eat 3/4 of a pizza, your friend eats 2/3 of the same size pizza. The bars show who ate more!</div>
    </div>`;

  const barRow = (id, f, color) => `
    <div>
      <div style="display:flex; align-items:center; gap:0.7rem; margin-bottom:0.3rem;">
        <span style="min-width:3rem; font-weight:bold; color:${color};">${f.num}/${f.den}</span>
        <label style="font-size:0.85rem;">top <button data-f="${id}" data-t="n" data-d="-1">−</button>
          <button data-f="${id}" data-t="n" data-d="1">+</button></label>
        <label style="font-size:0.85rem;">bottom <button data-f="${id}" data-t="d" data-d="-1">−</button>
          <button data-f="${id}" data-t="d" data-d="1">+</button></label>
      </div>
      <div style="display:grid; grid-template-columns:repeat(${f.den}, 1fr); gap:3px;">
        ${Array.from({ length: f.den }, (_, i) =>
          `<span style="height:34px; border-radius:7px; border:2px solid ${color};
            background:${i < f.num ? color : "transparent"};"></span>`).join("")}
      </div>
    </div>`;

  const draw = () => {
    const va = a.num / a.den;
    const vb = b.num / b.den;
    container.querySelector("#cpReadout").textContent =
      va === vb ? `${a.num}/${a.den} = ${b.num}/${b.den} — exactly equal!`
        : va > vb
          ? `${a.num}/${a.den} is bigger than ${b.num}/${b.den}`
          : `${b.num}/${b.den} is bigger than ${a.num}/${a.den}`;
    container.querySelector("#cpBars").innerHTML =
      barRow("a", a, "var(--topic)") + barRow("b", b, "var(--teal)");
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-f]");
    if (!btn) return;
    const f = btn.dataset.f === "a" ? a : b;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "n") f.num = Math.min(f.den, Math.max(1, f.num + delta));
    else { f.den = Math.min(12, Math.max(2, f.den + delta)); f.num = Math.min(f.num, f.den); }
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Add `load` to the comparing entry in `js/registry.js`**

```js
      { id: "comparing", name: "Comparing fractions", emoji: "⚖️", blurb: "Which is bigger?",
        load: () => import("./activities/fractions/comparing.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 48 tests passed".

- [ ] **Step 5: Verify in browser**

- `#/learn/fractions/comparing`: two bars with independent top/bottom steppers; readout flips between "bigger" directions; making 1/2 vs 2/4 shows "exactly equal!".
- Practice: 3-choice biggest-fraction questions.
- Fractions topic page: all 3 activities open; play one full round; home card shows stars.

- [ ] **Step 6: Commit**

```bash
git add js/activities/fractions/comparing.js js/registry.js tests/generators.test.js
git commit -m "feat: add comparing fractions activity, fractions topic complete"
```

---

### Task 4: Place-value builder (+ flip Decimals to ready)

**Files:**
- Create: `js/activities/decimals/place-value.js`
- Modify: `js/registry.js` (decimals topic: `status: "ready"`, add `load` to place-value entry ONLY)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract at `js/activities/decimals/place-value.js`.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as placeValue from "../js/activities/decimals/place-value.js";
```

```js
checkGenerator("place-value", placeValue.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/(\d+) hundreds \+ (\d+) tens \+ (\d+) ones/);
  assert(m, `prompt shape: ${q.prompt}`);
  const [h, t, o] = m.slice(1).map(Number);
  assertEqual(q.answer, 100 * h + 10 * t + o);
  assert(h >= 1 && h <= 9, "hundreds in 1..9");
  assert(t <= 9 && o <= 9, "tens/ones in 0..9");
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/decimals/place-value.js`**

```js
import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const h = randInt(1, 9);
    const t = randInt(0, 9);
    const o = randInt(0, 9);
    const prompt = `What number is ${h} hundreds + ${t} tens + ${o} ones?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: 100 * h + 10 * t + o,
      hint: `Write them in order: hundreds first, then tens, then ones — ${h}, then ${t}, then ${o}.`,
    };
  }
  return {
    type: "numeric",
    prompt: "What number is 3 hundreds + 4 tens + 7 ones?",
    answer: 347,
    hint: "Write them in order: hundreds first, then tens, then ones — 3, then 4, then 7.",
  };
}

export function mountPlay(container) {
  let h = 3, t = 4, o = 7;

  container.innerHTML = `
    <p class="quiz-prompt" id="pvReadout"></p>
    <div style="display:flex; justify-content:center; gap:1.6rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>Hundreds <button data-t="h" data-d="-1">−</button> <b id="pvH"></b> <button data-t="h" data-d="1">+</button></label>
      <label>Tens <button data-t="t" data-d="-1">−</button> <b id="pvT"></b> <button data-t="t" data-d="1">+</button></label>
      <label>Ones <button data-t="o" data-d="-1">−</button> <b id="pvO"></b> <button data-t="o" data-d="1">+</button></label>
    </div>
    <div id="pvBlocks" style="display:flex; gap:1.4rem; justify-content:center; align-items:flex-end; flex-wrap:wrap; margin-bottom:0.8rem;"></div>
    <p id="pvSum" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Make 500 using ZERO tens and zero ones. Now make 499 — what changed?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Craft sticks come in bundles of 100 and 10 — count bundles first, loose sticks last!</div>
    </div>`;

  const draw = () => {
    container.querySelector("#pvH").textContent = h;
    container.querySelector("#pvT").textContent = t;
    container.querySelector("#pvO").textContent = o;
    const total = 100 * h + 10 * t + o;
    container.querySelector("#pvReadout").textContent = `You built ${total}!`;
    const hundred = `<div style="width:56px; height:56px; border-radius:8px; background:var(--topic);
      color:#fff; display:flex; align-items:center; justify-content:center; font-weight:bold; font-size:0.8rem;">100</div>`;
    const ten = `<div style="width:16px; height:56px; border-radius:6px; background:var(--topic);
      opacity:0.75;"></div>`;
    const one = `<div style="width:14px; height:14px; border-radius:4px; background:var(--topic);
      opacity:0.55;"></div>`;
    container.querySelector("#pvBlocks").innerHTML = `
      <div style="display:flex; gap:5px; flex-wrap:wrap; max-width:200px;">${hundred.repeat(h)}</div>
      <div style="display:flex; gap:5px;">${ten.repeat(t)}</div>
      <div style="display:grid; grid-template-columns:repeat(3, 14px); gap:4px;">${one.repeat(o)}</div>`;
    container.querySelector("#pvSum").textContent =
      `${h} × 100 + ${t} × 10 + ${o} × 1 = ${total}`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "h") h = Math.min(9, Math.max(0, h + delta));
    else if (btn.dataset.t === "t") t = Math.min(9, Math.max(0, t + delta));
    else o = Math.min(9, Math.max(0, o + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Update `js/registry.js` — decimals topic**

`status: "soon"` → `status: "ready"`; add `load` to place-value ONLY:

```js
      { id: "place-value", name: "Place-value builder", emoji: "🔢", blurb: "Hundreds, tens, and ones",
        load: () => import("./activities/decimals/place-value.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 49 tests passed".

- [ ] **Step 5: Verify in browser**

- Home: Decimals and place value card amber/clickable, "0 of 9 stars". All 5 wave-one topics now colored; only the 4 wave-two placeholders remain "Coming soon".
- `#/learn/decimals/place-value`: three steppers; blocks resize; "500 with zero tens/ones" works (h stepper allows 0 too — readout shows 0 if all zero, acceptable sandbox state); sum line correct.
- Practice: numeric compose questions.

- [ ] **Step 6: Commit**

```bash
git add js/activities/decimals/place-value.js js/registry.js tests/generators.test.js
git commit -m "feat: add place-value builder, decimals topic goes live"
```

---

### Task 5: Zoom the number line activity

**Files:**
- Create: `js/activities/decimals/number-line-zoom.js`
- Modify: `js/registry.js` (add `load` to number-line-zoom entry)
- Modify: `js/quiz.js` (one attribute: `inputmode="numeric"` → `inputmode="decimal"` on the practice input, so tablet keyboards show a decimal point)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract at `js/activities/decimals/number-line-zoom.js`. First activity with decimal answers.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as numberLineZoom from "../js/activities/decimals/number-line-zoom.js";
```

```js
checkGenerator("number-line-zoom", numberLineZoom.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  let m = q.prompt.match(/halfway between (\d+) and (\d+)\?/);
  if (m) {
    const a = Number(m[1]);
    assertEqual(Number(m[2]), a + 1, "adjacent whole numbers");
    assertEqual(q.answer, (10 * a + 5) / 10);
    return;
  }
  m = q.prompt.match(/one tenth more than (\d+)\.(\d)\?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const [a, t] = m.slice(1).map(Number);
  assertEqual(q.answer, (10 * a + t + 1) / 10);
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/decimals/number-line-zoom.js`**

Note the decimal-safety rule: answers computed as one integer expression divided by 10 — never float addition chains.

```js
import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    let prompt, answer;
    if (Math.random() < 0.5) {
      const a = randInt(0, 8);
      prompt = `What number is exactly halfway between ${a} and ${a + 1}?`;
      answer = (10 * a + 5) / 10;
    } else {
      const a = randInt(0, 8);
      const t = randInt(0, 8);
      prompt = `What number is one tenth more than ${a}.${t}?`;
      answer = (10 * a + t + 1) / 10;
    }
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer,
      hint: `Zoom in! Between two whole numbers there are ten little steps: .1, .2, .3 … Type your answer with a dot, like 3.5`,
    };
  }
  return {
    type: "numeric",
    prompt: "What number is exactly halfway between 3 and 4?",
    answer: 3.5,
    hint: "Zoom in! Between 3 and 4 there are ten little steps: 3.1, 3.2 … halfway is the fifth step. Type it like 3.5",
  };
}

export function mountPlay(container) {
  let whole = 3;
  let tenth = null;

  container.innerHTML = `
    <p class="quiz-prompt" id="nzReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; margin-bottom:1rem;">
      <label>Zoom between <button data-d="-1">−</button> <b id="nzW"></b> and <b id="nzW2"></b> <button data-d="1">+</button></label>
    </div>
    <div id="nzTenths" style="display:grid; grid-template-columns:repeat(11, 1fr); gap:3px; max-width:560px; margin:0 auto 0.6rem;"></div>
    <div id="nzHundredths" style="display:grid; grid-template-columns:repeat(11, 1fr); gap:3px; max-width:560px; margin:0 auto 0.8rem;"></div>
    <p id="nzNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Tap 3.7, then find 3.75 hiding between 3.7 and 3.8!</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        You're not just "about 1 meter" tall — zoom in and you're 1.35 meters exactly!</div>
    </div>`;

  const tick = (label, highlight, clickable) =>
    `<button ${clickable ? `data-tenth="${label}"` : "disabled"} style="padding:0.45rem 0.1rem; font-size:0.7rem;
      border-radius:8px; border:2px solid ${highlight ? "var(--topic)" : "var(--line)"};
      background:${highlight ? "var(--topic-soft)" : "var(--card)"}; color:${highlight ? "var(--topic-deep)" : "var(--ink-soft)"};
      font-weight:${highlight ? "bold" : "normal"};">${label}</button>`;

  const draw = () => {
    container.querySelector("#nzW").textContent = whole;
    container.querySelector("#nzW2").textContent = whole + 1;
    container.querySelector("#nzReadout").textContent = tenth === null
      ? `Ten steps hide between ${whole} and ${whole + 1}`
      : `And ten MORE steps hide between ${tenth.toFixed(1)} and ${(Math.round(tenth * 10) + 1) / 10}!`;
    container.querySelector("#nzTenths").innerHTML = Array.from({ length: 11 }, (_, i) => {
      const value = (10 * whole + i) / 10;
      return tick(i === 10 ? String(whole + 1) : value.toFixed(1), tenth !== null && value === tenth, i < 10);
    }).join("");
    container.querySelector("#nzHundredths").innerHTML = tenth === null
      ? `<span style="grid-column:1/-1; text-align:center; color:var(--ink-soft); font-size:0.85rem;">Tap a number above to zoom in even deeper 🔍</span>`
      : Array.from({ length: 11 }, (_, i) => {
          const cents = Math.round(tenth * 100) + i;
          return tick((cents / 100).toFixed(2), false, false);
        }).join("");
    container.querySelector("#nzNote").textContent = tenth === null
      ? "Every little step is one tenth (0.1)."
      : "Every tiny step down here is one hundredth (0.01)!";
  };

  const onClick = (e) => {
    const zoomBtn = e.target.closest("button[data-d]");
    if (zoomBtn) {
      whole = Math.min(8, Math.max(0, whole + Number(zoomBtn.dataset.d)));
      tenth = null;
      draw();
      return;
    }
    const tenthBtn = e.target.closest("button[data-tenth]");
    if (tenthBtn) {
      tenth = Number(tenthBtn.dataset.tenth);
      draw();
    }
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Registry + quiz input mode**

Add `load` to the number-line-zoom entry in `js/registry.js`:

```js
      { id: "number-line-zoom", name: "Zoom the number line", emoji: "🔍", blurb: "Find the numbers between numbers",
        load: () => import("./activities/decimals/number-line-zoom.js") },
```

In `js/quiz.js`, change the practice input attribute (one substring):

```
inputmode="numeric"  →  inputmode="decimal"
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 50 tests passed".

- [ ] **Step 5: Verify in browser**

- `#/learn/decimals/number-line-zoom`: tenths row 3.0–4; tapping 3.7 reveals hundredths 3.70–3.80 and the note switches to hundredths; zoom steppers reset the second row; disabled end tick can't be tapped.
- Practice: answer a halfway question by typing e.g. `3.5` — accepted as correct; answer a one-tenth-more question (e.g. type `3.7` for "one tenth more than 3.6") — accepted. Wrong then correct still advances.
- Times-tables practice still accepts integer answers (inputmode change is cosmetic).

- [ ] **Step 6: Commit**

```bash
git add js/activities/decimals/number-line-zoom.js js/registry.js js/quiz.js tests/generators.test.js
git commit -m "feat: add number line zoom activity with decimal answers"
```

---

### Task 6: Money math activity + wave-one final sweep

**Files:**
- Create: `js/activities/decimals/money.js`
- Modify: `js/registry.js` (add `load` to money entry)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract at `js/activities/decimals/money.js`. Completes wave one.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as money from "../js/activities/decimals/money.js";
```

```js
checkGenerator("money", money.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/(\d+) × \$1, (\d+) × 10¢, (\d+) × 1¢/);
  assert(m, `prompt shape: ${q.prompt}`);
  const [d, t, p] = m.slice(1).map(Number);
  assertEqual(q.answer, (100 * d + 10 * t + p) / 100);
  assert(q.answer > 0, "never zero money");
  assert(d <= 5 && t <= 9 && p <= 9, "bounds");
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/decimals/money.js`**

```js
import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const d = randInt(0, 5);
    const t = randInt(0, 9);
    const p = randInt(0, 9);
    if (d + t + p === 0) continue;
    const prompt = `${d} × $1, ${t} × 10¢, ${p} × 1¢ — how much money is that, in dollars? (type it like 1.35)`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: (100 * d + 10 * t + p) / 100,
      hint: `Dollars go before the dot. Dimes are tenths, pennies are hundredths: $${d}.${t}${p}`,
    };
  }
  return {
    type: "numeric",
    prompt: "1 × $1, 3 × 10¢, 5 × 1¢ — how much money is that, in dollars? (type it like 1.35)",
    answer: 1.35,
    hint: "Dollars go before the dot. Dimes are tenths, pennies are hundredths: $1.35",
  };
}

export function mountPlay(container) {
  let dollars = 1, dimes = 3, pennies = 5;

  container.innerHTML = `
    <p class="quiz-prompt" id="mnReadout"></p>
    <div style="display:flex; justify-content:center; gap:0.7rem; flex-wrap:wrap; margin-bottom:1rem;">
      <button data-add="d">+ $1 💵</button>
      <button data-add="t">+ 10¢ 🪙</button>
      <button data-add="p">+ 1¢ 🟤</button>
      <button data-add="clear">Empty the purse</button>
    </div>
    <div id="mnPurse" style="display:flex; gap:1.2rem; justify-content:center; flex-wrap:wrap; margin-bottom:0.8rem; font-size:1.3rem;"></div>
    <p id="mnPlace" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Make exactly $2.07 — careful, there are no dimes in it!</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Bake sale! A cookie costs $1.35 — one dollar, three dimes, five pennies. Decimals ARE money!</div>
    </div>`;

  const draw = () => {
    const cents = 100 * dollars + 10 * dimes + pennies;
    const label = `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
    container.querySelector("#mnReadout").textContent = `Your purse holds ${label}`;
    container.querySelector("#mnPurse").innerHTML = `
      <span>${"💵".repeat(dollars) || "—"}</span>
      <span>${"🪙".repeat(dimes) || "—"}</span>
      <span>${"🟤".repeat(pennies) || "—"}</span>`;
    container.querySelector("#mnPlace").textContent =
      `${dollars} ones . ${dimes} tenths ${pennies} hundredths → ${label}`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-add]");
    if (!btn) return;
    const kind = btn.dataset.add;
    if (kind === "clear") { dollars = 0; dimes = 0; pennies = 0; }
    else if (kind === "d") dollars = Math.min(9, dollars + 1);
    else if (kind === "t") dimes = Math.min(9, dimes + 1);
    else pennies = Math.min(9, pennies + 1);
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Add `load` to the money entry in `js/registry.js`**

```js
      { id: "money", name: "Money math", emoji: "💰", blurb: "Coins, bills, and decimal points",
        load: () => import("./activities/decimals/money.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 51 tests passed".

- [ ] **Step 5: Wave-one final verification sweep**

1. Tests page: "All 51 tests passed" green.
2. Home: all 5 wave-one topics colored/clickable; exactly 4 "Coming soon" cards (Geometry, Measurement, Data and graphs, Algebra thinking).
3. Money play: build $2.07 (2 dollars, 0 dimes, 7 pennies) — readout `$2.07`, place line "2 ones . 0 tenths 7 hundredths"; "Empty the purse" zeroes it.
4. Practice one full round in EACH of the 6 new Plan 3 activities; confirm stars on home cards.
5. Decimal inputs: type `3.5` and `1.35` style answers in number-line-zoom and money practice — both accepted when correct.
6. Dashboard: "Stars earned … of 42"; all 5 topics listed with per-activity rows; export downloads; import restores; needs-help flag logic untouched.
7. Navigate into every wave-one activity (all 14), away, and back — console clean except the known favicon 404.
8. Tablet width (~768px): fraction wall, 100-chart, and money purse reflow without horizontal scroll.

- [ ] **Step 6: Commit**

```bash
git add js/activities/decimals/money.js js/registry.js tests/generators.test.js
git commit -m "feat: add money math activity, wave one complete"
```
