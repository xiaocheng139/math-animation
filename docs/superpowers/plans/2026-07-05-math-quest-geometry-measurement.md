# Math Quest — Geometry + Measurement Implementation Plan (Plan 4)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the Geometry topic (3 activities) and Measurement topic (2 activities) fully playable, following the activity pattern proven in waves one and two.

**Architecture:** Unchanged — one ES module per activity exporting `mountPlay(container)` and `generateQuestion(prev)`; registry entries gain activities/colors/taglines and flip `status` to `"ready"`. Task 1 adds the four wave-two color triples to the theme (a one-time platform touch). No engine changes.

**Tech Stack:** HTML + CSS + vanilla JavaScript (ES modules). No dependencies, no build step. Serve with `python3 -m http.server 8000`.

**Spec:** `docs/superpowers/specs/2026-07-05-math-quest-wave-two-design.md` (extends the wave-one spec)

## Global Constraints

- **Work on branch `math-quest-wave-two`** (create from `main` in Task 1). Commit locally; do NOT push — pushing `main` auto-deploys the live site, so deployment happens only at the final merge after Plan 5's review.
- Vanilla JS ES modules only. No npm, no build step, no external CDN/fonts/libraries.
- English only. Kid-facing copy short, playful, encouraging; never punishing. Emoji as icons. 2D flat visuals. **Metric units** (cm/m, g/kg, mL/L).
- Follow the existing Play-view idiom (`js/activities/division/fair-sharing.js` is the reference): inline styles, `var(--topic)`/`var(--topic-soft)`/`var(--topic-deep)`/`var(--ink-soft)`, `.quiz-prompt` readout, `.chip-row` with `.chip.try`/`.chip.life`, single delegated click listener, cleanup removes it (and clears any timers).
- Activity contract: `generateQuestion(prev)` → `{type:"choice", prompt, choices:[{label, correct}], hint}` (≥3 choices, exactly one correct, unique labels) or `{type:"numeric", prompt, answer, hint}`; optional `renderVisual(el)`; never repeats `prev.prompt`; bounded retry loop (30 tries) with a hardcoded fallback satisfying the same invariants.
- Decimal answers (ruler): halves only, computed as one integer expression divided by 2 — exact in IEEE-754.
- Every generator gets a `checkGenerator(name, generateQuestion, checkAnswer)` entry in `tests/generators.test.js`; the callback verifies answer correctness by parsing the prompt (using exported tables where the plan says so).
- Tests page `http://localhost:8000/tests/tests.html` must show green. Current count: 52. Each task adds exactly 1 (53, 54, 55, 56, 57).
- Registry: geometry flips to `"ready"` in Task 1; measurement flips in Task 4. **Unlike earlier plans, a topic's activities array contains ONLY the activities built so far** — each task appends its own entry (with `load`). This keeps the registry-integrity test ("every ready topic's activities are all loadable") green throughout and means kids never see a dead card mid-plan. The topic card's activity count grows as tasks land; that's expected.
- Commit after every task with the trailer `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.

---

### Task 1: Shape safari (+ wave-two theme colors + flip Geometry to ready)

**Files:**
- Create: `js/activities/geometry/shapes.js`
- Modify: `css/theme.css` (append four color triples + four `t-` classes)
- Modify: `js/registry.js` (geometry topic: color, tagline, activities, `status: "ready"`, `load` on shapes ONLY)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt`, `shuffle` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract; also exports `SHAPES` — array of `{name, sides}` for 3..10 sides — which the test imports.
- Theme classes `t-blue`, `t-grass`, `t-cyan`, `t-indigo` (Tasks 4+ and Plan 5 rely on these existing).

- [ ] **Step 0: Create the branch**

```bash
git checkout -b math-quest-wave-two main
```

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

Append to the imports:

```js
import * as shapes from "../js/activities/geometry/shapes.js";
```

Append at the bottom:

```js
checkGenerator("shapes", shapes.generateQuestion, (q) => {
  if (q.type === "numeric") {
    const m = q.prompt.match(/How many (?:sides|corners) does a (\w+) have\?/);
    assert(m, `prompt shape: ${q.prompt}`);
    const entry = shapes.SHAPES.find((s) => s.name === m[1]);
    assert(entry, `known shape: ${m[1]}`);
    assertEqual(q.answer, entry.sides);
  } else {
    const m = q.prompt.match(/Which shape has (\d+) sides\?/);
    assert(m, `prompt shape: ${q.prompt}`);
    const n = Number(m[1]);
    for (const c of q.choices) {
      const entry = shapes.SHAPES.find((s) => s.name === c.label);
      assert(entry, `known shape: ${c.label}`);
      if (c.correct) assertEqual(entry.sides, n);
      else assert(entry.sides !== n, `${c.label} must not have ${n} sides`);
    }
  }
});
```

Reload `http://localhost:8000/tests/tests.html`. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/geometry/shapes.js`**

```js
import { randInt, shuffle } from "../../quiz.js";

export const SHAPES = [
  { name: "triangle", sides: 3 },
  { name: "quadrilateral", sides: 4 },
  { name: "pentagon", sides: 5 },
  { name: "hexagon", sides: 6 },
  { name: "heptagon", sides: 7 },
  { name: "octagon", sides: 8 },
  { name: "nonagon", sides: 9 },
  { name: "decagon", sides: 10 },
];

function polygonPoints(sides, cx, cy, r) {
  return Array.from({ length: sides }, (_, i) => {
    const angle = (2 * Math.PI * i) / sides - Math.PI / 2;
    return `${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`;
  }).join(" ");
}

function shapeVisual(sides) {
  return (el) => {
    el.innerHTML = `<svg viewBox="0 0 160 160" width="150" aria-hidden="true">
      <polygon points="${polygonPoints(sides, 80, 80, 65)}"
        fill="var(--topic-soft)" stroke="var(--topic)" stroke-width="5" stroke-linejoin="round"/>
    </svg>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const shape = SHAPES[randInt(0, SHAPES.length - 1)];
    const variant = randInt(0, 2);
    let q;
    if (variant === 2) {
      const wrongs = shuffle(SHAPES.filter((s) => s.sides !== shape.sides)).slice(0, 3);
      q = {
        type: "choice",
        prompt: `Which shape has ${shape.sides} sides?`,
        choices: shuffle([
          { label: shape.name, correct: true },
          ...wrongs.map((s) => ({ label: s.name, correct: false })),
        ]),
        hint: `Count them out: ${shape.sides} sides means ${shape.sides} corners too.`,
      };
    } else {
      const word = variant === 0 ? "sides" : "corners";
      q = {
        type: "numeric",
        prompt: `How many ${word} does a ${shape.name} have?`,
        renderVisual: shapeVisual(shape.sides),
        answer: shape.sides,
        hint: `Trace the shape with your finger and count each ${word === "sides" ? "side" : "corner"} as you go.`,
      };
    }
    if (prev && prev.prompt === q.prompt) continue;
    return q;
  }
  return {
    type: "numeric",
    prompt: "How many sides does a hexagon have?",
    renderVisual: shapeVisual(6),
    answer: 6,
    hint: "Trace the shape with your finger and count each side as you go.",
  };
}

export function mountPlay(container) {
  let sides = 5;

  container.innerHTML = `
    <p class="quiz-prompt" id="shReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; margin-bottom:0.6rem;">
      <label>Sides <button data-d="-1">−</button> <b id="shN"></b> <button data-d="1">+</button></label>
    </div>
    <div id="shShape" style="display:flex; justify-content:center; margin-bottom:0.6rem;"></div>
    <p id="shNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Crank the sides all the way up. What does the shape start to look like?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        A stop sign is an octagon — 8 sides so you can spot it from any direction!</div>
    </div>`;

  const draw = () => {
    const shape = SHAPES.find((s) => s.sides === sides);
    container.querySelector("#shN").textContent = sides;
    container.querySelector("#shReadout").textContent =
      `This is a ${shape.name} — ${sides} sides, ${sides} corners`;
    shapeVisual(sides)(container.querySelector("#shShape"));
    container.querySelector("#shNote").textContent =
      sides === 10 ? "Ten sides! One more and grown-ups run out of everyday names." :
      sides === 4 ? "Squares and rectangles are both quadrilaterals!" :
      "Sides and corners always match — count either one.";
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-d]");
    if (!btn) return;
    sides = Math.min(10, Math.max(3, sides + Number(btn.dataset.d)));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Append wave-two colors to `css/theme.css`** (inside `:root` for the variables; the `t-` classes go next to the existing `t-` classes)

```css
  --blue: #378add; --blue-soft: #e6f1fb; --blue-deep: #0c447c;
  --grass: #35a06a; --grass-soft: #e3f4ea; --grass-deep: #14603a;
  --cyan: #12a5c9; --cyan-soft: #e2f6fb; --cyan-deep: #075a70;
  --indigo: #4f63d2; --indigo-soft: #eaedfb; --indigo-deep: #26337f;
```

```css
.t-blue { --topic: var(--blue); --topic-soft: var(--blue-soft); --topic-deep: var(--blue-deep); }
.t-grass { --topic: var(--grass); --topic-soft: var(--grass-soft); --topic-deep: var(--grass-deep); }
.t-cyan { --topic: var(--cyan); --topic-soft: var(--cyan-soft); --topic-deep: var(--cyan-deep); }
.t-indigo { --topic: var(--indigo); --topic-soft: var(--indigo-soft); --topic-deep: var(--indigo-deep); }
```

- [ ] **Step 4: Update `js/registry.js` — geometry topic**

Replace the placeholder line

```js
  { id: "geometry", name: "Geometry", emoji: "📐", color: "gray", status: "soon", tagline: "", activities: [] },
```

with:

```js
  {
    id: "geometry", name: "Geometry", emoji: "📐", color: "blue",
    status: "ready", tagline: "Shapes, corners, and clever angles",
    activities: [
      { id: "shapes", name: "Shape safari", emoji: "🔷", blurb: "Spot the shape, count the sides",
        load: () => import("./activities/geometry/shapes.js") },
    ],
  },
```

(`angles` and `perimeter-area` entries are APPENDED by Tasks 2 and 3 — do not add them yet; the registry-integrity test requires every listed activity to be loadable.)

- [ ] **Step 5: Reload tests page** — Expected: green "All 53 tests passed".

- [ ] **Step 6: Verify in browser**

- Home: Geometry card is now blue and clickable ("0 of 3 stars", 1 activity — the count grows as Tasks 2–3 land); Measurement/Data/Algebra still gray "Coming soon".
- `#/learn/geometry/shapes`: sides stepper 3–10 redraws and renames the polygon; notes change at 4 and 10.
- Practice: numeric side/corner questions show the polygon visual; the choice variant offers 4 shape names.

- [ ] **Step 7: Commit**

```bash
git add js/activities/geometry/shapes.js css/theme.css js/registry.js tests/generators.test.js
git commit -m "feat: add shape safari activity, geometry topic goes live"
```

---

### Task 2: Angle explorer activity

**Files:**
- Create: `js/activities/geometry/angles.js`
- Modify: `js/registry.js` (add `load` to angles entry)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract; exports `classify(deg)` → `"acute" | "right angle" | "obtuse" | "straight"` (test imports it).

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as angles from "../js/activities/geometry/angles.js";
```

```js
checkGenerator("angles", angles.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  const m = q.prompt.match(/An angle measures (\d+)°\. What kind of angle is it\?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const deg = Number(m[1]);
  assert(deg >= 15 && deg <= 180 && deg % 15 === 0, "deg in 15..180 step 15");
  const kind = angles.classify(deg);
  for (const c of q.choices) {
    assertEqual(c.correct, c.label === kind, `choice ${c.label} vs ${kind}`);
  }
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/geometry/angles.js`**

```js
import { randInt } from "../../quiz.js";

export function classify(deg) {
  if (deg < 90) return "acute";
  if (deg === 90) return "right angle";
  if (deg < 180) return "obtuse";
  return "straight";
}

const KINDS = ["acute", "right angle", "obtuse", "straight"];

function angleVisual(deg) {
  return (el) => {
    const rad = (deg * Math.PI) / 180;
    const tipX = 90 + 70 * Math.cos(rad);
    const tipY = 100 - 70 * Math.sin(rad);
    const arcX = 90 + 28 * Math.cos(rad);
    const arcY = 100 - 28 * Math.sin(rad);
    el.innerHTML = `<svg viewBox="0 0 190 115" width="190" aria-hidden="true">
      <path d="M 118 100 A 28 28 0 0 0 ${arcX.toFixed(1)} ${arcY.toFixed(1)} L 90 100 Z"
        fill="var(--topic-soft)"/>
      <line x1="90" y1="100" x2="165" y2="100" stroke="var(--ink)" stroke-width="4" stroke-linecap="round"/>
      <line x1="90" y1="100" x2="${tipX.toFixed(1)}" y2="${tipY.toFixed(1)}"
        stroke="var(--topic)" stroke-width="4" stroke-linecap="round"/>
      <circle cx="90" cy="100" r="4.5" fill="var(--ink)"/>
    </svg>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const deg = 15 * randInt(1, 12);
    const prompt = `An angle measures ${deg}°. What kind of angle is it?`;
    if (prev && prev.prompt === prompt) continue;
    const kind = classify(deg);
    return {
      type: "choice",
      prompt,
      renderVisual: angleVisual(deg),
      choices: KINDS.map((k) => ({ label: k, correct: k === kind })),
      hint: `A right angle is exactly 90° — a perfect square corner. Is ${deg}° smaller, bigger, or spot on?`,
    };
  }
  return {
    type: "choice",
    prompt: "An angle measures 120°. What kind of angle is it?",
    renderVisual: angleVisual(120),
    choices: [
      { label: "acute", correct: false },
      { label: "right angle", correct: false },
      { label: "obtuse", correct: true },
      { label: "straight", correct: false },
    ],
    hint: "A right angle is exactly 90° — a perfect square corner. Is 120° smaller, bigger, or spot on?",
  };
}

export function mountPlay(container) {
  let deg = 45;

  container.innerHTML = `
    <p class="quiz-prompt" id="agReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; margin-bottom:0.6rem;">
      <label>Turn <button data-d="-1">−</button> <b id="agD"></b> <button data-d="1">+</button></label>
    </div>
    <div id="agShape" style="display:flex; justify-content:center; margin-bottom:0.6rem;"></div>
    <p id="agNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Make the exact corner of a square. What number does it land on?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Clock hands make angles all day — at 3 o'clock they make a perfect right angle!</div>
    </div>`;

  const draw = () => {
    container.querySelector("#agD").textContent = `${deg}°`;
    container.querySelector("#agReadout").textContent = `${deg}° — that's ${classify(deg) === "acute" ? "an" : classify(deg) === "obtuse" ? "an" : "a"} ${classify(deg)}!`;
    angleVisual(deg)(container.querySelector("#agShape"));
    container.querySelector("#agNote").textContent =
      deg === 90 ? "Exactly 90° — square corner, like a book!" :
      deg === 180 ? "A straight line — the angle opened all the way flat." :
      deg < 90 ? "Smaller than 90° — sharp and pointy (acute)." :
      "Bigger than 90° — wide open (obtuse).";
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-d]");
    if (!btn) return;
    deg = Math.min(180, Math.max(15, deg + 15 * Number(btn.dataset.d)));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Append the angles entry to the geometry activities array in `js/registry.js`** (after the shapes entry)

```js
      { id: "angles", name: "Angle explorer", emoji: "📐", blurb: "Sharp, square, or wide?",
        load: () => import("./activities/geometry/angles.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 54 tests passed".

- [ ] **Step 5: Verify in browser**

- `#/learn/geometry/angles`: stepper turns the colored arm in 15° steps; label/note flip at 90° and 180°; readout grammar reads naturally.
- Practice: angle drawing renders above 4 kind-choices; answer one.

- [ ] **Step 6: Commit**

```bash
git add js/activities/geometry/angles.js js/registry.js tests/generators.test.js
git commit -m "feat: add angle explorer activity"
```

---

### Task 3: Perimeter and area activity (Geometry complete)

**Files:**
- Create: `js/activities/geometry/perimeter-area.js`
- Modify: `js/registry.js` (add `load` to perimeter-area entry)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as perimeterArea from "../js/activities/geometry/perimeter-area.js";
```

```js
checkGenerator("perimeter-area", perimeterArea.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/A rectangle is (\d+) squares wide and (\d+) squares tall\. What is its (perimeter|area)\?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const w = Number(m[1]);
  const h = Number(m[2]);
  assert(w >= 2 && w <= 9 && h >= 2 && h <= 9, "w,h in 2..9");
  assertEqual(q.answer, m[3] === "perimeter" ? 2 * (w + h) : w * h);
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/geometry/perimeter-area.js`**

```js
import { randInt } from "../../quiz.js";

function gridVisual(w, h) {
  return (el) => {
    el.innerHTML = `<div style="display:grid; grid-template-columns:repeat(${w}, 22px); gap:2px;
      padding:5px; background:var(--topic-soft); border-radius:10px;">
      ${`<span style="width:22px; height:22px; border-radius:4px; background:var(--card);
        border:2px solid var(--topic);"></span>`.repeat(w * h)}
    </div>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const w = randInt(2, 9);
    const h = randInt(2, 9);
    const kind = Math.random() < 0.5 ? "perimeter" : "area";
    const prompt = `A rectangle is ${w} squares wide and ${h} squares tall. What is its ${kind}?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      renderVisual: gridVisual(w, h),
      answer: kind === "perimeter" ? 2 * (w + h) : w * h,
      hint: kind === "perimeter"
        ? `Walk the fence: ${w} + ${h} + ${w} + ${h}. Count every step around the outside!`
        : `Count the grass: ${h} rows with ${w} squares each — that's ${h} × ${w}.`,
    };
  }
  return {
    type: "numeric",
    prompt: "A rectangle is 4 squares wide and 3 squares tall. What is its area?",
    renderVisual: gridVisual(4, 3),
    answer: 12,
    hint: "Count the grass: 3 rows with 4 squares each — that's 3 × 4.",
  };
}

export function mountPlay(container) {
  let w = 4;
  let h = 3;
  let mode = "fence";

  container.innerHTML = `
    <p class="quiz-prompt" id="paReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:0.8rem;">
      <label>Wide <button data-t="w" data-d="-1">−</button> <b id="paW"></b> <button data-t="w" data-d="1">+</button></label>
      <label>Tall <button data-t="h" data-d="-1">−</button> <b id="paH"></b> <button data-t="h" data-d="1">+</button></label>
    </div>
    <div style="display:flex; justify-content:center; gap:0.7rem; margin-bottom:0.8rem;">
      <button data-mode="fence" id="paFence">🚧 Walk the fence</button>
      <button data-mode="grass" id="paGrass">🌱 Count the grass</button>
    </div>
    <div id="paGrid" style="display:flex; justify-content:center; margin-bottom:0.6rem;"></div>
    <p id="paNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Find two different rectangles that both have area 12. Do they have the same perimeter?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        The fence around a garden is the perimeter. The grass seed you need to fill it is the area!</div>
    </div>`;

  const draw = () => {
    container.querySelector("#paW").textContent = w;
    container.querySelector("#paH").textContent = h;
    const per = 2 * (w + h);
    const area = w * h;
    container.querySelector("#paReadout").textContent =
      mode === "fence" ? `Perimeter: ${w} + ${h} + ${w} + ${h} = ${per}` : `Area: ${w} × ${h} = ${area}`;
    container.querySelector("#paFence").style.fontWeight = mode === "fence" ? "bold" : "normal";
    container.querySelector("#paGrass").style.fontWeight = mode === "grass" ? "bold" : "normal";
    const fill = mode === "grass" ? "var(--topic)" : "var(--card)";
    const cells = `<span style="width:26px; height:26px; border-radius:5px; background:${fill};
      border:2px solid var(--topic);"></span>`.repeat(w * h);
    container.querySelector("#paGrid").innerHTML =
      `<div style="display:grid; grid-template-columns:repeat(${w}, 26px); gap:2px; padding:7px;
        border-radius:12px; border:5px ${mode === "fence" ? "solid var(--topic-deep)" : "solid transparent"};
        background:var(--topic-soft);">${cells}</div>`;
    container.querySelector("#paNote").textContent =
      mode === "fence"
        ? `The dark border is the fence — ${per} steps all the way around.`
        : `Every square inside is filled — ${area} squares of grass.`;
  };

  const onClick = (e) => {
    const modeBtn = e.target.closest("button[data-mode]");
    if (modeBtn) { mode = modeBtn.dataset.mode; draw(); return; }
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "w") w = Math.min(9, Math.max(2, w + delta));
    else h = Math.min(9, Math.max(2, h + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

Design note: the fence is rendered as the thick outer border of the grid container, NOT as colored border cells — border-cell count (2W+2H−4) is not the perimeter (2W+2H), and highlighting cells would teach the wrong model.

- [ ] **Step 3: Append the perimeter-area entry to the geometry activities array in `js/registry.js`** (after the angles entry)

```js
      { id: "perimeter-area", name: "Perimeter and area", emoji: "🏡", blurb: "Fence it or fill it",
        load: () => import("./activities/geometry/perimeter-area.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 55 tests passed".

- [ ] **Step 5: Verify in browser**

- `#/learn/geometry/perimeter-area`: steppers resize the grid; "Walk the fence" shows the thick dark outline + sum readout; "Count the grass" fills the cells + product readout.
- Practice: both perimeter and area questions appear with the grid visual; answer one of each kind if the round offers them.
- Geometry topic page: all 3 activities open; play one full round and confirm stars land on the home card.

- [ ] **Step 6: Commit**

```bash
git add js/activities/geometry/perimeter-area.js js/registry.js tests/generators.test.js
git commit -m "feat: add perimeter and area activity, geometry topic complete"
```

---

### Task 4: Read the ruler (+ flip Measurement to ready)

**Files:**
- Create: `js/activities/measurement/ruler.js`
- Modify: `js/registry.js` (measurement topic: color, tagline, activities, `status: "ready"`, `load` on ruler ONLY)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt` from `js/quiz.js`; `checkGenerator` from tests; theme class `t-grass` (Task 1).
- Produces: standard activity contract.

Design note (spec amendment, already reflected in the spec's ruler section): the bar starts at a non-zero mark — "starts at 2 cm, ends at 9.5 cm" — so prompts are parseable AND it teaches the "broken ruler" skill (length = end − start, not just read-the-end).

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as ruler from "../js/activities/measurement/ruler.js";
```

```js
checkGenerator("ruler", ruler.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/starts at ([\d.]+) cm and ends at ([\d.]+) cm/);
  assert(m, `prompt shape: ${q.prompt}`);
  const start = Number(m[1]);
  const end = Number(m[2]);
  assert(end <= 15, "fits the ruler");
  assertEqual(q.answer, (end * 2 - start * 2) / 2, "length = end - start");
  assert(q.answer >= 1 && q.answer <= 10, "length in 1..10");
  assertEqual(Number.isInteger(q.answer * 2), true, "half-cm steps");
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/measurement/ruler.js`**

```js
import { randInt } from "../../quiz.js";

function rulerVisual(start, end) {
  return (el) => {
    const scale = 24;
    const x0 = 20;
    let ticks = "";
    for (let c = 0; c <= 15; c++) {
      ticks += `<line x1="${x0 + c * scale}" y1="34" x2="${x0 + c * scale}" y2="52" stroke="var(--ink)" stroke-width="2"/>
        <text x="${x0 + c * scale}" y="66" font-size="10" text-anchor="middle" fill="var(--ink-soft)">${c}</text>`;
      if (c < 15) {
        ticks += `<line x1="${x0 + c * scale + scale / 2}" y1="42" x2="${x0 + c * scale + scale / 2}" y2="52" stroke="var(--ink-soft)" stroke-width="1.5"/>`;
      }
    }
    el.innerHTML = `<svg viewBox="0 0 400 74" width="100%" style="max-width:430px;" aria-hidden="true">
      <rect x="${x0}" y="34" width="${15 * scale}" height="20" fill="var(--card)" stroke="var(--ink)" stroke-width="2" rx="3"/>
      ${ticks}
      <rect x="${x0 + start * scale}" y="14" width="${(end - start) * scale}" height="14" rx="7" fill="var(--topic)"/>
    </svg>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const startHalves = randInt(0, 10);
    const lengthHalves = randInt(2, 20);
    if (startHalves + lengthHalves > 30) continue;
    const start = startHalves / 2;
    const length = lengthHalves / 2;
    const end = (startHalves + lengthHalves) / 2;
    const prompt = `The bar starts at ${start} cm and ends at ${end} cm on the ruler. How long is the bar, in centimetres?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      renderVisual: rulerVisual(start, end),
      answer: length,
      hint: `Length is the gap between the marks: ${end} take away ${start}. (Type halves with a dot, like 7.5)`,
    };
  }
  return {
    type: "numeric",
    prompt: "The bar starts at 2 cm and ends at 9.5 cm on the ruler. How long is the bar, in centimetres?",
    renderVisual: rulerVisual(2, 9.5),
    answer: 7.5,
    hint: "Length is the gap between the marks: 9.5 take away 2. (Type halves with a dot, like 7.5)",
  };
}

export function mountPlay(container) {
  let startHalves = 4;
  let lengthHalves = 11;

  container.innerHTML = `
    <p class="quiz-prompt" id="ruReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:0.8rem;">
      <label>Starts at <button data-t="s" data-d="-1">−</button> <b id="ruS"></b> <button data-t="s" data-d="1">+</button></label>
      <label>Length <button data-t="l" data-d="-1">−</button> <b id="ruL"></b> <button data-t="l" data-d="1">+</button></label>
    </div>
    <div id="ruRuler" style="display:flex; justify-content:center; margin-bottom:0.6rem;"></div>
    <p id="ruNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Slide the bar so it starts at 3. Did its length change? Why not?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Measure your pencil! Line it up anywhere on the ruler — the length is the gap between the ends.</div>
    </div>`;

  const draw = () => {
    if (startHalves + lengthHalves > 30) startHalves = 30 - lengthHalves;
    const start = startHalves / 2;
    const length = lengthHalves / 2;
    const end = (startHalves + lengthHalves) / 2;
    container.querySelector("#ruS").textContent = `${start} cm`;
    container.querySelector("#ruL").textContent = `${length} cm`;
    container.querySelector("#ruReadout").textContent =
      `From ${start} cm to ${end} cm — the bar is ${length} cm long`;
    rulerVisual(start, end)(container.querySelector("#ruRuler"));
    container.querySelector("#ruNote").textContent =
      start === 0 ? "Starting at 0 makes reading easy — the end mark IS the length."
        : "Not starting at 0? No problem: end mark take away start mark.";
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "s") startHalves = Math.min(30 - lengthHalves, Math.max(0, startHalves + delta));
    else lengthHalves = Math.min(Math.min(20, 30 - startHalves), Math.max(2, lengthHalves + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
```

- [ ] **Step 3: Update `js/registry.js` — measurement topic**

Replace the placeholder line

```js
  { id: "measurement", name: "Measurement", emoji: "📏", color: "gray", status: "soon", tagline: "", activities: [] },
```

with:

```js
  {
    id: "measurement", name: "Measurement", emoji: "📏", color: "grass",
    status: "ready", tagline: "How long, how heavy, how much?",
    activities: [
      { id: "ruler", name: "Read the ruler", emoji: "📏", blurb: "How long is it really?",
        load: () => import("./activities/measurement/ruler.js") },
    ],
  },
```

(The `units` entry is APPENDED by Task 5 — do not add it yet.)

- [ ] **Step 4: Reload tests page** — Expected: green "All 56 tests passed".

- [ ] **Step 5: Verify in browser**

- Home: Measurement card is green and clickable ("0 of 3 stars", 1 activity — units lands next task).
- `#/learn/measurement/ruler`: start/length steppers move the bar in half-cm steps; bar never runs past 15; note switches when start is 0.
- Practice: type a half answer like `7.5` — accepted; whole answers too.

- [ ] **Step 6: Commit**

```bash
git add js/activities/measurement/ruler.js js/registry.js tests/generators.test.js
git commit -m "feat: add read-the-ruler activity, measurement topic goes live"
```

---

### Task 5: Unit match-up + Plan 4 verification sweep

**Files:**
- Create: `js/activities/measurement/units.js`
- Modify: `js/registry.js` (add `load` to units entry)
- Modify: `tests/generators.test.js` (add import + checkGenerator block)

**Interfaces:**
- Consumes: `randInt`, `shuffle` from `js/quiz.js`; `checkGenerator` from tests.
- Produces: standard activity contract; exports `ITEMS` (array of `{phrase, unit}`) and `DIMENSIONS` (map unit → `"length" | "mass" | "volume"`) — the test imports both.

- [ ] **Step 1: Add failing generator checks to `tests/generators.test.js`**

```js
import * as units from "../js/activities/measurement/units.js";
```

```js
checkGenerator("units", units.generateQuestion, (q) => {
  if (q.type === "numeric") {
    const m = q.prompt.match(/How many (\w+) are in (\d+) (\w+)\?/);
    assert(m, `prompt shape: ${q.prompt}`);
    const factor = { m: 100, kg: 1000, L: 1000 }[m[3]];
    assert(factor, `known big unit: ${m[3]}`);
    assertEqual(q.answer, Number(m[2]) * factor);
  } else {
    const m = q.prompt.match(/Which unit is best for measuring (.+)\?/);
    assert(m, `prompt shape: ${q.prompt}`);
    const item = units.ITEMS.find((i) => i.phrase === m[1]);
    assert(item, `known item: ${m[1]}`);
    for (const c of q.choices) {
      if (c.correct) assertEqual(c.label, item.unit);
      else assert(units.DIMENSIONS[c.label] !== units.DIMENSIONS[item.unit],
        `wrong choice ${c.label} must be a different dimension`);
    }
  }
});
```

Reload tests page. Expected: FAIL (module missing).

- [ ] **Step 2: Implement `js/activities/measurement/units.js`**

```js
import { randInt, shuffle } from "../../quiz.js";

export const DIMENSIONS = {
  cm: "length", m: "length", g: "mass", kg: "mass", mL: "volume", L: "volume",
};

export const ITEMS = [
  { phrase: "the length of a pencil", unit: "cm" },
  { phrase: "the length of an ant", unit: "cm" },
  { phrase: "the length of a bus", unit: "m" },
  { phrase: "the height of a door", unit: "m" },
  { phrase: "the mass of an apple", unit: "g" },
  { phrase: "the mass of a feather", unit: "g" },
  { phrase: "the mass of an elephant", unit: "kg" },
  { phrase: "the mass of your school bag", unit: "kg" },
  { phrase: "the medicine in a spoon", unit: "mL" },
  { phrase: "the juice in a juice box", unit: "mL" },
  { phrase: "the water in a bathtub", unit: "L" },
  { phrase: "the water in a fish tank", unit: "L" },
];

const CONVERSIONS = [
  ["cm", "m", 100],
  ["g", "kg", 1000],
  ["mL", "L", 1000],
];

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    let q;
    if (Math.random() < 0.5) {
      const [small, big, factor] = CONVERSIONS[randInt(0, 2)];
      const n = randInt(2, 9);
      q = {
        type: "numeric",
        prompt: `How many ${small} are in ${n} ${big}?`,
        answer: n * factor,
        hint: `1 ${big} is ${factor} ${small}. So ${n} ${big} is ${n} × ${factor}.`,
      };
    } else {
      const item = ITEMS[randInt(0, ITEMS.length - 1)];
      const wrongs = shuffle(
        Object.keys(DIMENSIONS).filter((u) => DIMENSIONS[u] !== DIMENSIONS[item.unit])
      ).slice(0, 3);
      q = {
        type: "choice",
        prompt: `Which unit is best for measuring ${item.phrase}?`,
        choices: shuffle([
          { label: item.unit, correct: true },
          ...wrongs.map((u) => ({ label: u, correct: false })),
        ]),
        hint: `Is it a length, a mass, or a liquid? Pick the unit family first, then think big or small.`,
      };
    }
    if (prev && prev.prompt === q.prompt) continue;
    return q;
  }
  return {
    type: "numeric",
    prompt: "How many cm are in 3 m?",
    answer: 300,
    hint: "1 m is 100 cm. So 3 m is 3 × 100.",
  };
}

export function mountPlay(container) {
  let current = null;
  let score = 0;
  let played = 0;
  let timer = null;

  container.innerHTML = `
    <p class="quiz-prompt" id="unPrompt"></p>
    <div id="unButtons" style="display:flex; justify-content:center; gap:0.6rem; flex-wrap:wrap; margin-bottom:0.8rem;">
      ${["cm", "m", "g", "kg", "mL", "L"].map((u) => `<button data-unit="${u}" style="min-width:64px; font-size:1.1rem;">${u}</button>`).join("")}
    </div>
    <p id="unFeedback" style="text-align:center; min-height:1.6rem; font-weight:bold;"></p>
    <p id="unScore" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        What would you measure in litres at your house? Find three things!</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Nobody weighs an elephant in grams — you'd be writing zeros all day. Big things get big units!</div>
    </div>`;

  const next = () => {
    current = ITEMS[randInt(0, ITEMS.length - 1)];
    container.querySelector("#unPrompt").textContent =
      `Which unit fits ${current.phrase}?`;
    container.querySelector("#unFeedback").textContent = "";
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-unit]");
    if (!btn || !current) return;
    played += 1;
    const fb = container.querySelector("#unFeedback");
    if (btn.dataset.unit === current.unit) {
      score += 1;
      fb.textContent = `Yes! ${current.unit} is just right. 🎉`;
      fb.style.color = "var(--topic-deep)";
    } else {
      fb.textContent = `Hmm — ${current.phrase} is best in ${current.unit}.`;
      fb.style.color = "var(--ink-soft)";
    }
    container.querySelector("#unScore").textContent = `Matched ${score} of ${played}`;
    const held = current;
    current = null;
    timer = setTimeout(() => { if (held) next(); }, 1100);
  };

  container.addEventListener("click", onClick);
  next();
  return () => {
    clearTimeout(timer);
    container.removeEventListener("click", onClick);
  };
}
```

- [ ] **Step 3: Append the units entry to the measurement activities array in `js/registry.js`** (after the ruler entry)

```js
      { id: "units", name: "Unit match-up", emoji: "🐘", blurb: "Pick the right unit",
        load: () => import("./activities/measurement/units.js") },
```

- [ ] **Step 4: Reload tests page** — Expected: green "All 57 tests passed".

- [ ] **Step 5: Plan 4 verification sweep**

1. Tests page: "All 57 tests passed" green.
2. Home: Geometry (blue) and Measurement (green) live; only Data and graphs + Algebra thinking remain "Coming soon"; card star counts correct.
3. Play one full practice round in EACH of the 5 new activities (shapes, angles, perimeter-area, ruler, units); confirm stars land on home cards.
4. Unit match-up play: right answer flashes praise and advances after ~1s; wrong answer names the right unit; tally updates; navigating away mid-timeout doesn't error (cleanup clears the timer).
5. Dashboard `#/grown-ups`: "Stars earned … of 57"; geometry + measurement rows with per-activity detail.
6. Navigate into each new activity, away, and back — console clean (known favicon 404 excepted).
7. Tablet width (~768px): shape SVG, angle SVG, grid, ruler, and unit buttons reflow without horizontal scroll.

- [ ] **Step 6: Commit**

```bash
git add js/activities/measurement/units.js js/registry.js tests/generators.test.js
git commit -m "feat: add unit match-up activity, measurement topic complete"
```
