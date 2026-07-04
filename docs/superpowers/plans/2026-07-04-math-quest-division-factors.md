# Math Quest — Division + Factors and Multiples Implementation Plan (Plan 2)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Division topic (3 activities) and Factors and multiples topic (2 activities) fully playable, following the activity pattern proven in Plan 1.

**Architecture:** Unchanged from Plan 1 — each activity is one ES module in `js/activities/<topic>/` exporting `mountPlay(container)` and `generateQuestion(prev)`. The registry gains `load` functions and flips each topic's `status` to `"ready"`. Home page, routing, practice engine, stars, and dashboard pick everything up automatically. No platform code changes.

**Tech Stack:** HTML + CSS + vanilla JavaScript (ES modules). No dependencies, no build step. Serve with `python3 -m http.server 8000`.

**Spec:** `docs/superpowers/specs/2026-07-03-math-quest-website-design.md`
**Preceding plan:** `docs/superpowers/plans/2026-07-03-math-quest-platform-and-multiplication.md` (all 11 tasks complete; 40 tests green)

## Global Constraints

- Vanilla JS ES modules only. No npm, no build step, no external CDN/fonts/libraries.
- English only. Kid-facing copy is short, playful, encouraging; never punishing.
- 2D flat visuals. Emoji as icons. Follow the existing Play-view idiom (see `js/activities/multiplication/times-tables.js`): inline styles, `var(--topic)` / `var(--topic-soft)` / `var(--ink-soft)` colors, `.quiz-prompt` readout, `.chip-row` with `.chip.try` and `.chip.life` cards.
- Activity module contract (must match exactly — the practice engine depends on it):
  - `mountPlay(container)` → returns a cleanup function that removes any listeners it added.
  - `generateQuestion(prev)` → `{type:"choice", prompt, choices:[{label, correct}], hint}` or `{type:"numeric", prompt, answer, hint}`; never repeats `prev.prompt`; bounded retry loop with a hardcoded fallback question (see times-tables.js lines 4–30 for the idiom).
- Every generator gets a `checkGenerator(name, generateQuestion, checkAnswer)` entry in `tests/generators.test.js` (the helper runs 100 iterations checking shape, unique choices, exactly-one-correct, and no immediate repeats — the per-activity `checkAnswer` callback must verify answer CORRECTNESS by parsing the prompt).
- Tests run by opening `http://localhost:8000/tests/tests.html` — must show "All N tests passed" in green. Current count: 40. Each task adds exactly 1 (41, 42, 43, 44, 45).
- Question difficulty: grade 3–4. Divisors/factors in 2–9 range; dividends ≤ 90.
- Mid-plan accepted state: a topic is flipped to `"ready"` by its FIRST activity task, so its not-yet-built activity cards route back home when clicked. This resolves as the remaining tasks land (all within this plan).
- Commit after every task with the trailer `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.

---

### Task 1: Fair sharing activity (+ flip Division to ready)

**Files:**
- Create: `js/activities/division/fair-sharing.js`
- Modify: `js/registry.js` (division topic: add `load` to fair-sharing entry, set topic `status: "ready"`)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt` from `js/quiz.js`; `checkGenerator` from `tests/generators.test.js`.
- Produces: standard activity contract at `js/activities/division/fair-sharing.js`.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

Append to the imports:

```js
import * as fairSharing from "../js/activities/division/fair-sharing.js";
```

Append at the bottom:

```js
checkGenerator("fair-sharing", fairSharing.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/Share (\d+) cookies among (\d+) friends/);
  assert(m, `prompt shape: ${q.prompt}`);
  const total = Number(m[1]);
  const friends = Number(m[2]);
  assertEqual(total % friends, 0, "must divide evenly");
  assertEqual(q.answer, total / friends);
  assert(friends >= 2 && friends <= 9, "friends in 2..9");
  assert(q.answer >= 2 && q.answer <= 9, "quotient in 2..9");
});
```

Reload `http://localhost:8000/tests/tests.html`. Expected: FAIL — module `../js/activities/division/fair-sharing.js` not found.

- [ ] **Step 2: Implement `js/activities/division/fair-sharing.js`**

```js
import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const friends = randInt(2, 9);
    const each = randInt(2, 9);
    const total = friends * each;
    const prompt = `Share ${total} cookies among ${friends} friends. How many cookies does each friend get?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: each,
      hint: `${friends} × ? = ${total}. Deal them out one at a time: everyone gets one cookie each round!`,
    };
  }
  return {
    type: "numeric",
    prompt: "Share 12 cookies among 3 friends. How many cookies does each friend get?",
    answer: 4,
    hint: "3 × ? = 12. Deal them out one at a time: everyone gets one cookie each round!",
  };
}

export function mountPlay(container) {
  let cookies = 12;
  let friends = 3;

  container.innerHTML = `
    <p class="quiz-prompt" id="fsReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>Cookies <button data-t="c" data-d="-1">−</button> <b id="fsC"></b> <button data-t="c" data-d="1">+</button></label>
      <label>Friends <button data-t="f" data-d="-1">−</button> <b id="fsF"></b> <button data-t="f" data-d="1">+</button></label>
    </div>
    <div id="fsPlates" style="display:flex; flex-wrap:wrap; gap:0.9rem; justify-content:center; margin-bottom:0.8rem;"></div>
    <p id="fsLeft" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Set 13 cookies and 4 friends. Is that fair? What could you do with the extras?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Snack time! 12 cookies, 3 friends — deal them out like cards so nobody complains.</div>
    </div>`;

  const draw = () => {
    const each = Math.floor(cookies / friends);
    const left = cookies % friends;
    container.querySelector("#fsC").textContent = cookies;
    container.querySelector("#fsF").textContent = friends;
    container.querySelector("#fsReadout").textContent =
      `${cookies} cookies ÷ ${friends} friends = ${each} each` + (left ? ` (${left} left over)` : "");
    container.querySelector("#fsPlates").innerHTML = Array.from({ length: friends }, () =>
      `<div style="background:var(--topic-soft); border-radius:50%; width:110px; height:110px;
        display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:2px;
        font-size:${each > 8 ? "0.8rem" : "1.05rem"}; padding:10px;">${"🍪".repeat(each) || "…"}</div>`
    ).join("");
    container.querySelector("#fsLeft").textContent = left
      ? `${"🍪".repeat(left)} ${left} left over — not enough for another fair round!`
      : "Everyone got the same. Fair!";
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "c") cookies = Math.min(36, Math.max(1, cookies + delta));
    else friends = Math.min(6, Math.max(2, friends + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Update `js/registry.js` — division topic**

Change the division entry: `status: "soon"` → `status: "ready"`, and add the `load` function to fair-sharing only:

```js
      { id: "fair-sharing", name: "Fair sharing", emoji: "🍪", blurb: "Everyone gets the same",
        load: () => import("./activities/division/fair-sharing.js") },
```

(`remainders` and `fact-families` entries stay without `load` — Tasks 2 and 3 add them.)

- [ ] **Step 4: Reload tests page** — Expected: green "All 41 tests passed".

- [ ] **Step 5: Verify in browser**

Open `http://localhost:8000/`:
- Division card is now teal and clickable, shows "⭐ 0 of 9 stars" and a progress bar.
- Division topic page shows 3 activity cards; Fair sharing opens.
- Play mode: steppers work (cookies 1–36, friends 2–6); plates redistribute; "13 cookies, 4 friends" shows 1 left over with the message; readout correct.
- Practice mode: numeric questions accept typed answers; wrong answer shows the dealing hint.
- Clicking the other two division cards routes back home (accepted mid-plan state).

- [ ] **Step 6: Commit**

```bash
git add js/activities/division/fair-sharing.js js/registry.js tests/generators.test.js
git commit -m "feat: add fair sharing activity, division topic goes live"
```

---

### Task 2: Grouping and remainders activity

**Files:**
- Create: `js/activities/division/remainders.js`
- Modify: `js/registry.js` (add `load` to remainders entry)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract at `js/activities/division/remainders.js`.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as remainders from "../js/activities/division/remainders.js";
```

```js
checkGenerator("remainders", remainders.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/You have (\d+) eggs\. Each carton holds (\d+)/);
  assert(m, `prompt shape: ${q.prompt}`);
  const total = Number(m[1]);
  const size = Number(m[2]);
  assertEqual(q.answer, total % size, "answer is the remainder");
  assert(q.answer >= 1 && q.answer < size, "remainder in 1..size-1");
  assert(size >= 3 && size <= 9, "carton size in 3..9");
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/division/remainders.js`**

```js
import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const size = randInt(3, 9);
    const cartons = randInt(2, 9);
    const left = randInt(1, size - 1);
    const total = size * cartons + left;
    const prompt = `You have ${total} eggs. Each carton holds ${size}. How many eggs are left over after you fill as many cartons as you can?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: left,
      hint: `${cartons} full cartons hold ${size * cartons} eggs. How many more do you have than ${size * cartons}?`,
    };
  }
  return {
    type: "numeric",
    prompt: "You have 20 eggs. Each carton holds 6. How many eggs are left over after you fill as many cartons as you can?",
    answer: 2,
    hint: "3 full cartons hold 18 eggs. How many more do you have than 18?",
  };
}

export function mountPlay(container) {
  let eggs = 20;

  container.innerHTML = `
    <p class="quiz-prompt" id="rmReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; margin-bottom:1rem;">
      <label>Eggs <button data-d="-1">−</button> <b id="rmE"></b> <button data-d="1">+</button></label>
    </div>
    <div id="rmCartons" style="display:flex; flex-wrap:wrap; gap:0.9rem; justify-content:center; align-items:center; margin-bottom:0.8rem;"></div>
    <p id="rmNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Find a number of eggs that fills every carton perfectly — remainder zero!</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Egg cartons hold 6. With 20 eggs you fill 3 cartons and carry 2 loose ones very, very carefully.</div>
    </div>`;

  const draw = () => {
    const full = Math.floor(eggs / 6);
    const left = eggs % 6;
    container.querySelector("#rmE").textContent = eggs;
    container.querySelector("#rmReadout").textContent = `${eggs} ÷ 6 = ${full} R${left}`;
    const carton = `<div style="background:var(--topic-soft); border-radius:12px; padding:8px;
      display:grid; grid-template-columns:repeat(3, 1.5rem); gap:4px; font-size:1.1rem;">${"🥚".repeat(6)}</div>`;
    const loose = left
      ? `<div style="font-size:1.3rem; letter-spacing:4px;">${"🥚".repeat(left)}</div>` : "";
    container.querySelector("#rmCartons").innerHTML = carton.repeat(full) + loose;
    container.querySelector("#rmNote").textContent = left
      ? `${full} full cartons, ${left} left over — that's the remainder!`
      : `${full} full cartons, nothing left over. Perfect packing!`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-d]");
    if (!btn) return;
    eggs = Math.min(40, Math.max(1, eggs + Number(btn.dataset.d)));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Add `load` to the remainders entry in `js/registry.js`**

```js
      { id: "remainders", name: "Grouping and remainders", emoji: "🥚", blurb: "Pack the cartons, spot the leftovers",
        load: () => import("./activities/division/remainders.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 42 tests passed".

- [ ] **Step 5: Verify in browser**

Open `http://localhost:8000/#/learn/division/remainders`:
- Play: egg stepper 1–40; full cartons render as 3×2 egg grids; loose eggs shown; `20 ÷ 6 = 3 R2` readout; remainder-zero case shows "Perfect packing!"
- Practice: numeric remainder questions; hint references the full cartons.

- [ ] **Step 6: Commit**

```bash
git add js/activities/division/remainders.js js/registry.js tests/generators.test.js
git commit -m "feat: add grouping and remainders activity"
```

---

### Task 3: Fact families activity

**Files:**
- Create: `js/activities/division/fact-families.js`
- Modify: `js/registry.js` (add `load` to fact-families entry)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract at `js/activities/division/fact-families.js`.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as factFamilies from "../js/activities/division/fact-families.js";
```

```js
checkGenerator("fact-families", factFamilies.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/(\d+) × (\d+) = (\d+)\. So (\d+) ÷ (\d+) = \?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const [a, b, c, dividend, divisor] = m.slice(1).map(Number);
  assertEqual(c, a * b, "product correct");
  assertEqual(dividend, c, "divides the product");
  assert(divisor === a || divisor === b, "divisor from the family");
  assertEqual(q.answer, c / divisor);
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/division/fact-families.js`**

```js
import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const c = a * b;
    const divisor = Math.random() < 0.5 ? a : b;
    const prompt = `${a} × ${b} = ${c}. So ${c} ÷ ${divisor} = ?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: c / divisor,
      hint: `Same fact family! ${a}, ${b}, and ${c} stick together: if ${a} × ${b} = ${c}, then ${c} ÷ ${divisor} is the other number.`,
    };
  }
  return {
    type: "numeric",
    prompt: "3 × 4 = 12. So 12 ÷ 3 = ?",
    answer: 4,
    hint: "Same fact family! 3, 4, and 12 stick together: if 3 × 4 = 12, then 12 ÷ 3 is the other number.",
  };
}

export function mountPlay(container) {
  let a = 3;
  let b = 4;

  container.innerHTML = `
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>First <button data-t="a" data-d="-1">−</button> <b id="ffA"></b> <button data-t="a" data-d="1">+</button></label>
      <label>Second <button data-t="b" data-d="-1">−</button> <b id="ffB"></b> <button data-t="b" data-d="1">+</button></label>
    </div>
    <div style="display:flex; justify-content:center; margin-bottom:1rem;">
      <div id="ffTri" style="width:220px; height:170px; background:var(--topic-soft);
        clip-path:polygon(50% 0, 100% 100%, 0 100%); position:relative;
        font-size:1.5rem; font-weight:bold;">
        <span id="ffTop" style="position:absolute; top:12px; left:50%; transform:translateX(-50%); color:var(--topic-deep);"></span>
        <span id="ffL" style="position:absolute; bottom:10px; left:34px;"></span>
        <span id="ffR" style="position:absolute; bottom:10px; right:34px;"></span>
        <span style="position:absolute; top:64px; left:50%; transform:translateX(-50%); font-size:0.85rem; color:var(--ink-soft);">× and ÷</span>
      </div>
    </div>
    <div id="ffFacts" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:0.6rem; max-width:560px; margin:0 auto; text-align:center; font-size:1.15rem;"></div>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Make the two bottom numbers the same. How many different facts are left?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        3 bags with 4 apples each is 12 apples. Pouring 12 apples back into 3 bags? That's division undoing multiplication!</div>
    </div>`;

  const draw = () => {
    const c = a * b;
    container.querySelector("#ffA").textContent = a;
    container.querySelector("#ffB").textContent = b;
    container.querySelector("#ffTop").textContent = c;
    container.querySelector("#ffL").textContent = a;
    container.querySelector("#ffR").textContent = b;
    const fact = (text) =>
      `<div style="background:var(--topic-soft); color:var(--topic-deep); border-radius:12px; padding:0.5rem;">${text}</div>`;
    const facts = a === b
      ? [`${a} × ${b} = ${c}`, `${c} ÷ ${a} = ${b}`]
      : [`${a} × ${b} = ${c}`, `${b} × ${a} = ${c}`, `${c} ÷ ${a} = ${b}`, `${c} ÷ ${b} = ${a}`];
    container.querySelector("#ffFacts").innerHTML = facts.map(fact).join("");
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "a") a = Math.min(9, Math.max(2, a + delta));
    else b = Math.min(9, Math.max(2, b + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Add `load` to the fact-families entry in `js/registry.js`**

```js
      { id: "fact-families", name: "Fact families", emoji: "🔺", blurb: "× and ÷ are best friends",
        load: () => import("./activities/division/fact-families.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 43 tests passed".

- [ ] **Step 5: Verify in browser**

Open `http://localhost:8000/#/learn/division/fact-families`:
- Play: triangle shows product on top, factors at bottom; steppers update it; equal factors (e.g. 4 and 4) show only 2 facts.
- Practice: numeric fact-family questions work end to end.
- Division topic page: all 3 activities now open; play a full practice round in one of them and confirm the topic card's star count updates on home.

- [ ] **Step 6: Commit**

```bash
git add js/activities/division/fact-families.js js/registry.js tests/generators.test.js
git commit -m "feat: add fact families activity, division topic complete"
```

---

### Task 4: Factor rectangles activity (+ flip Factors and multiples to ready)

**Files:**
- Create: `js/activities/factors-multiples/factor-rectangles.js`
- Modify: `js/registry.js` (factors-multiples topic: add `load` to factor-rectangles entry, set topic `status: "ready"`)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt`, `shuffle` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract at `js/activities/factors-multiples/factor-rectangles.js`.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as factorRectangles from "../js/activities/factors-multiples/factor-rectangles.js";
```

```js
checkGenerator("factor-rectangles", factorRectangles.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  const m = q.prompt.match(/factor of (\d+)\?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const n = Number(m[1]);
  for (const c of q.choices) {
    if (c.correct) assertEqual(n % Number(c.label), 0, `${c.label} should divide ${n}`);
    else assert(n % Number(c.label) !== 0, `${c.label} should NOT divide ${n}`);
  }
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/factors-multiples/factor-rectangles.js`**

```js
import { randInt, shuffle } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const d = randInt(2, 9);
    const n = d * randInt(2, 9);
    const prompt = `Which of these is a factor of ${n}?`;
    if (prev && prev.prompt === prompt) continue;
    const pool = [2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19]
      .filter((w) => n % w !== 0);
    if (pool.length < 3) continue;
    const wrongs = shuffle(pool).slice(0, 3);
    return {
      type: "choice",
      prompt,
      choices: shuffle([
        { label: String(d), correct: true },
        ...wrongs.map((w) => ({ label: String(w), correct: false })),
      ]),
      hint: `A factor makes a perfect rectangle. Can you arrange ${n} tiles into rows of that size with none left over?`,
    };
  }
  return {
    type: "choice",
    prompt: "Which of these is a factor of 12?",
    hint: "A factor makes a perfect rectangle. Can you arrange 12 tiles into rows of that size with none left over?",
    choices: [
      { label: "3", correct: true },
      { label: "5", correct: false },
      { label: "7", correct: false },
      { label: "11", correct: false },
    ],
  };
}

export function mountPlay(container) {
  let n = 12;

  container.innerHTML = `
    <p class="quiz-prompt" id="frReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; margin-bottom:1rem;">
      <label>Tiles <button data-d="-1">−</button> <b id="frN"></b> <button data-d="1">+</button></label>
    </div>
    <div id="frRects" style="display:flex; flex-wrap:wrap; gap:1.2rem; justify-content:center; align-items:flex-end; margin-bottom:0.8rem;"></div>
    <p id="frNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Find a number that makes only ONE skinny rectangle. Those special numbers are called prime!</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        12 cupcakes fit on a tray as 1×12, 2×6, or 3×4 — bakers pick the tray that fits the box!</div>
    </div>`;

  const draw = () => {
    container.querySelector("#frN").textContent = n;
    const pairs = [];
    for (let r = 1; r * r <= n; r++) if (n % r === 0) pairs.push([r, n / r]);
    const factors = [...new Set(pairs.flat())].sort((x, y) => x - y);
    container.querySelector("#frReadout").textContent = `Factors of ${n}: ${factors.join(", ")}`;
    container.querySelector("#frRects").innerHTML = pairs.map(([r, c]) =>
      `<div style="text-align:center;">
        <div style="display:grid; grid-template-columns:repeat(${c}, 13px); gap:2px; margin-bottom:4px;">
          ${`<span style="width:13px; height:13px; border-radius:3px; background:var(--topic);"></span>`.repeat(r * c)}
        </div>
        <small style="color:var(--topic-deep); font-weight:bold;">${r} × ${c}</small>
      </div>`
    ).join("");
    container.querySelector("#frNote").textContent = pairs.length === 1 && n > 1
      ? `Only one skinny rectangle — ${n} is prime!`
      : `${pairs.length} different rectangles.`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-d]");
    if (!btn) return;
    n = Math.min(36, Math.max(1, n + Number(btn.dataset.d)));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Update `js/registry.js` — factors-multiples topic**

Set `status: "ready"` and add `load` to factor-rectangles only:

```js
      { id: "factor-rectangles", name: "Factor rectangles", emoji: "🧁", blurb: "Every way to arrange the tiles",
        load: () => import("./activities/factors-multiples/factor-rectangles.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 44 tests passed".

- [ ] **Step 5: Verify in browser**

- Home: Factors and multiples card is now pink and clickable ("0 of 6 stars").
- `#/learn/factors-multiples/factor-rectangles`: tiles stepper 1–36; 12 shows three rectangles (1×12, 2×6, 3×4); 13 shows "prime!" note; factors list correct.
- Practice: factor questions; hint mentions rectangles.

- [ ] **Step 6: Commit**

```bash
git add js/activities/factors-multiples/factor-rectangles.js js/registry.js tests/generators.test.js
git commit -m "feat: add factor rectangles activity, factors topic goes live"
```

---

### Task 5: Multiples hopscotch activity + Plan 2 verification sweep

**Files:**
- Create: `js/activities/factors-multiples/multiples-hopscotch.js`
- Modify: `js/registry.js` (add `load` to multiples-hopscotch entry)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt`, `shuffle` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract at `js/activities/factors-multiples/multiples-hopscotch.js`.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as multiplesHopscotch from "../js/activities/factors-multiples/multiples-hopscotch.js";
```

```js
checkGenerator("multiples-hopscotch", multiplesHopscotch.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  const m = q.prompt.match(/multiple of (\d+)\?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const n = Number(m[1]);
  for (const c of q.choices) {
    if (c.correct) assertEqual(Number(c.label) % n, 0, `${c.label} should be a multiple of ${n}`);
    else assert(Number(c.label) % n !== 0, `${c.label} should NOT be a multiple of ${n}`);
  }
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/factors-multiples/multiples-hopscotch.js`**

```js
import { randInt, shuffle } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const n = randInt(2, 9);
    const correct = n * randInt(2, 9);
    const prompt = `Which of these is a multiple of ${n}?`;
    if (prev && prev.prompt === prompt) continue;
    const wrongs = new Set();
    for (const w of [correct + 1, correct - 1, correct + n + 1, correct + 2, correct - 2, correct + n - 1]) {
      if (w > 0 && w % n !== 0) wrongs.add(w);
      if (wrongs.size === 3) break;
    }
    if (wrongs.size < 3) continue;
    const hops = Array.from({ length: 5 }, (_, i) => (i + 1) * n).join(", ");
    return {
      type: "choice",
      prompt,
      choices: shuffle([
        { label: String(correct), correct: true },
        ...[...wrongs].map((w) => ({ label: String(w), correct: false })),
      ]),
      hint: `Hop by ${n}s: ${hops}… Keep hopping — do you land on one of these?`,
    };
  }
  return {
    type: "choice",
    prompt: "Which of these is a multiple of 5?",
    hint: "Hop by 5s: 5, 10, 15, 20, 25… Keep hopping — do you land on one of these?",
    choices: [
      { label: "35", correct: true },
      { label: "36", correct: false },
      { label: "34", correct: false },
      { label: "41", correct: false },
    ],
  };
}

export function mountPlay(container) {
  let a = 3;
  let b = 4;

  container.innerHTML = `
    <p class="quiz-prompt" id="mhReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>🐇 hops by <button data-t="a" data-d="-1">−</button> <b id="mhA"></b> <button data-t="a" data-d="1">+</button></label>
      <label>🐸 hops by <button data-t="b" data-d="-1">−</button> <b id="mhB"></b> <button data-t="b" data-d="1">+</button></label>
    </div>
    <div id="mhChart" style="display:grid; grid-template-columns:repeat(10, minmax(24px, 34px)); gap:3px; justify-content:center; margin-bottom:0.8rem;"></div>
    <p id="mhCommon" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Set both hoppers to meet on as FEW squares as possible. Which pair is worst at meeting?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Counting nickels is hopping by 5s: 5, 10, 15, 20… your piggy bank does hopscotch!</div>
    </div>`;

  const draw = () => {
    container.querySelector("#mhA").textContent = a;
    container.querySelector("#mhB").textContent = b;
    container.querySelector("#mhReadout").textContent = `Hopping by ${a}s and ${b}s on the 100 chart`;
    let cells = "";
    const common = [];
    for (let i = 1; i <= 100; i++) {
      const inA = i % a === 0;
      const inB = i % b === 0;
      if (inA && inB) common.push(i);
      const bg = inA && inB ? "var(--purple)" : inA ? "var(--topic)" : inB ? "var(--teal)" : "var(--topic-soft)";
      const fg = inA || inB ? "#fff" : "var(--ink-soft)";
      cells += `<span style="aspect-ratio:1; display:flex; align-items:center; justify-content:center;
        border-radius:8px; font-size:0.72rem; font-weight:bold; background:${bg}; color:${fg};">${i}</span>`;
    }
    container.querySelector("#mhChart").innerHTML = cells;
    container.querySelector("#mhCommon").textContent = common.length
      ? `Both land on: ${common.slice(0, 8).join(", ")}${common.length > 8 ? "…" : ""} — common multiples!`
      : "They never meet on this chart!";
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "a") a = Math.min(10, Math.max(2, a + delta));
    else b = Math.min(10, Math.max(2, b + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Add `load` to the multiples-hopscotch entry in `js/registry.js`**

```js
      { id: "multiples-hopscotch", name: "Multiples hopscotch", emoji: "🐇", blurb: "Hop the number chart in jumps",
        load: () => import("./activities/factors-multiples/multiples-hopscotch.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 45 tests passed".

- [ ] **Step 5: Plan 2 verification sweep**

1. Tests page: "All 45 tests passed" green.
2. Home: Multiplication, Division, Factors and multiples all colored/clickable; Fractions, Decimals + wave-two still "Coming soon"; header star total unchanged by the flips.
3. `#/learn/factors-multiples/multiples-hopscotch`: chart colors multiples of 3 (pink), 4 (teal), 12 (purple); common-multiples readout right; steppers clamp 2–10.
4. Play one full practice round in each of the 5 new activities — stars land on home cards and the dashboard.
5. Dashboard `#/grown-ups`: "Stars earned … of 24"; division + factors topics appear with per-activity detail rows.
6. Navigate into each new activity, away, and back — no console errors.

- [ ] **Step 6: Commit**

```bash
git add js/activities/factors-multiples/multiples-hopscotch.js js/registry.js tests/generators.test.js
git commit -m "feat: add multiples hopscotch activity, factors topic complete"
```
