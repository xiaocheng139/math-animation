# Math Quest — kids' primary-school math website

**Date:** 2026-07-03
**Status:** Approved design, pending implementation plan

## Overview

Convert the existing single-page multiplication grid animator into "Math Quest": a colorful, kid-friendly website where a grade 3–4 child learns primary-school math through interactive visual activities, and a parent tracks progress on a separate dashboard.

## Audience and constraints

- Personal/family use: one child (grades 3–4), on the family's own devices. No accounts, no backend.
- All progress stored in the browser via `localStorage`.
- English only.
- Works with mouse and touch (iPad-friendly, large touch targets). Desktop-first layout that reflows on tablet.
- Vanilla HTML/CSS/JS with ES modules. No build step, no dependencies. Runs from any static server (`python -m http.server`) or GitHub Pages. ES modules require HTTP — double-clicking `index.html` from the file system is not supported.

## Visual design

- 2D flat illustration style: bright colors, bold rounded shapes, generous corner radii, playful rounded typography. No 3D/isometric rendering (2.5D was considered and explicitly rejected).
- Topic and UI icons are emoji — zero assets to maintain, colorful by default, renders everywhere.
- Each topic has a fixed color identity (multiplication purple, division teal, fractions coral, factors/multiples pink, decimals amber) used consistently on the home card and inside every page of that topic.
- One mascot character (single inline SVG, a few expressions) appears in feedback and encouragement moments.
- Sound: a few short synthesized WebAudio chimes (correct, round complete, star earned). No audio files. Mute toggle in the header; mute state persisted in settings.
- The parent dashboard is deliberately plainer than the kid pages.

## Site map

Single `index.html`, hash-routed:

| Route | Page |
|---|---|
| `#/` | Home — topic catalog |
| `#/topic/:topicId` | Topic page — its activities as cards |
| `#/learn/:topicId/:activityId` | Activity page — Play and Practice modes |
| `#/grown-ups` | Parent dashboard |

Unknown routes redirect to `#/`.

### Home page

- Header: site name + mascot, total star count, small low-key "Grown-ups" button (styled boring on purpose so kids skip it).
- Greeting line.
- Grid of topic cards: icon, name, activity count, progress bar, stars earned/total.
- Future topics render as grayed cards with a "Coming soon" badge so the full journey is visible: Geometry, Measurement, Data and graphs, Algebra thinking.

### Topic page

- Topic-colored header, back button.
- One card per activity: name, one-line blurb, stars earned (0–3), "Play" button.

### Activity page

Every activity follows the same recipe:

1. **Play mode** — an interactive playground demonstrating the concept. Big controls, instant visual response, impossible to fail. Contains:
   - the interactive demo itself;
   - a "Try this!" challenge chip nudging exploration;
   - a "Real life" callout card connecting the concept to daily life.
2. **Practice mode** — rounds of 10 generated questions, one at a time, heavily visual.
   - Correct on first try: celebration (confetti + mascot + chime), counts toward round score, streak counter ("3 in a row!").
   - Wrong: gentle visual hint, second try. Retry success does not count toward the score.
   - Round end: score screen, stars earned, "Play again".

Mode toggle (Play / Practice) sits in the activity header next to the activity's star display.

## Stars

3 stars per activity, always **computed** from stored stats (never stored directly), with kid-transparent rules:

- ⭐ Finish your first practice round (any score).
- ⭐⭐ Score 8 or better in a round.
- ⭐⭐⭐ Score a perfect 10.

14 activities × 3 = 42 stars site-wide in wave one.

## Question generation

No hand-written question bank. Each activity module exports a generator producing random questions within grade-appropriate bounds, so practice never repeats and difficulty is controlled per activity. Question shape:

```js
{
  type: "choice" | "numeric",       // multiple choice or numeric input
  prompt: "Which fraction is bigger?",
  renderVisual(el),                  // optional: draws the question's visual into el
  choices: [{ label, renderVisual?, correct }],  // for type "choice" (2–4 options)
  answer: 42,                        // for type "numeric"
  hint: "Look at how far each bar reaches."
}
```

Generators must avoid immediate repeats (retry until different from the previous question).

## Wave-one content catalog

14 activities across 5 topics. Each listed with Play demo and real-life hook.

### Multiplication (purple)
1. **Area model** — port of the existing grid animator: build rectangles, step through how 15×15 morphs into 14×16 (grid and rectangle modes). Real life: rows of chairs in a classroom.
2. **Times tables playground** — "groups of" visualization plus skip-counting highlights on a number grid. Real life: sticker packs.
3. **Big numbers by splitting** — partial products: 14×16 splits into 10×16 + 4×16 as colored regions. Real life: counting a stadium section.

### Division (teal)
1. **Fair sharing** — drag cookies onto plates until every plate has the same. Real life: sharing snacks with friends.
2. **Grouping and remainders** — pack eggs into cartons of 6; leftovers are the remainder. Real life: egg cartons.
3. **Fact families** — the ×/÷ triangle: 3, 4, 12 make four related facts. Real life: undoing "3 bags of 4 apples".

### Factors and multiples (pink)
1. **Factor rectangles** — arrange 12 tiles into every possible rectangle → factor pairs; primes make only one skinny rectangle. Real life: arranging cupcakes on trays.
2. **Multiples hopscotch** — hop along a 100-chart by 3s, 4s, 5s; spot patterns and common multiples. Real life: counting nickels.

### Fractions (coral)
1. **What is a fraction?** — cut a pizza/chocolate bar, shade pieces, name the fraction. Real life: pizza night.
2. **Equivalent fractions** — a fraction wall showing ½ = 2/4 = 4/8 lining up. Real life: half a sandwich cut differently.
3. **Comparing fractions** — side-by-side adjustable fraction bars with a "which is bigger" readout. Real life: who ate more pizza.

### Decimals and place value (amber)
1. **Place-value builder** — compose numbers from hundreds/tens/ones pieces; see 347 as 3-4-7 blocks. Real life: bundling craft sticks.
2. **Zoom the number line** — zoom between 3 and 4 to find 3.7, then 3.75. Real life: measuring your height.
3. **Money math** — make amounts from coins and bills; connect $1.35 to decimals. Real life: the school bake sale.

## Parent dashboard (`#/grown-ups`)

Read-only reporting plus admin actions:

- **Summary metrics:** stars earned/total, questions answered, first-try accuracy, days practiced out of the last 14.
- **Recent activity chart:** questions answered per day, last 14 days (simple CSS/SVG bars, no chart library).
- **Per-topic breakdown:** expandable row per topic — stars, first-try accuracy, last practiced; per-activity detail inside.
- **"Needs help" flag:** shown on an activity with ≥ 20 first-try attempts and first-try accuracy < 65%. Names the specific activity, surfaces on its topic row.
- **Admin actions:** export progress (JSON file download), import backup (file picker, validated), reset progress (confirm step required).

## Data model

One `localStorage` key: `mathquest.progress.v1`.

```json
{
  "version": 1,
  "activities": {
    "multiplication/area-model": {
      "rounds": 5,
      "bestScore": 9,
      "firstTryCorrect": 38,
      "firstTryAttempts": 50,
      "lastPlayed": "2026-07-03"
    }
  },
  "daily": { "2026-07-03": 24 },
  "settings": { "muted": false }
}
```

- `daily` maps ISO date → questions answered that day (drives the dashboard chart; entries older than ~60 days pruned on write).
- Stars, accuracy, and "needs help" are all derived at read time.
- Corrupt/unparseable data: raw string is copied to `mathquest.progress.corrupt`, app starts fresh. Never crash on bad data.
- Export = pretty-printed JSON download. Import = validate `version` and shape before replacing.

## Architecture

```
index.html                    single entry, loads js/main.js as ES module
css/theme.css                 palette, typography, buttons, cards, per-topic colors
css/components.css            header, topic cards, quiz screens, dashboard
js/main.js                    boot + hash router
js/registry.js                topic/activity catalog (data-driven)
js/store.js                   progress storage API over localStorage
js/quiz.js                    practice engine: rounds, feedback, streaks, star rules
js/ui.js                      shared widgets: header, star bars, confetti, mascot bubble
js/dashboard.js               grown-ups page
js/activities/<topic>/<activity>.js   one module per activity
assets/mascot.svg             mascot character
tests/tests.html              zero-dependency browser test page
```

### Registry entry shape

```js
{
  id: "fractions",
  name: "Fractions",
  color: "coral",
  icon: "🍕",
  status: "ready",            // or "soon"
  activities: [
    {
      id: "comparing",
      name: "Comparing fractions",
      blurb: "Which is bigger?",
      load: () => import("./activities/fractions/comparing.js")
    }
  ]
}
```

Activity modules are lazy-loaded via dynamic `import()` on navigation. Adding a topic = write activity modules + one registry entry; home, routing, practice, and dashboard pick it up automatically.

### Activity module contract

```js
export function mountPlay(container, ctx) { ... return cleanup; }
export function generateQuestion(prev) { ... return question; }
```

`ctx` provides topic color and shared UI helpers. `cleanup` removes listeners/timers on navigation. `prev` lets the generator avoid repeating the previous question.

## Error handling

- Storage: all reads/writes wrapped; quota or parse failures degrade to in-memory state with a console warning.
- Router: unknown hash → home.
- Import: invalid file → friendly error message, existing data untouched.
- Generators: pure functions over bounded random ints; no external input.

## Migration of existing files

- `app.js` + `styles.css` (grid animator) are ported into `js/activities/multiplication/area-model.js` with the kid theme applied; the interaction model (step controls, grid/rectangle modes, draggable pieces) is preserved. Originals deleted after the port.
- `index.html` is replaced by the new shell.
- `generate_multiplication_worksheet.py` stays at the repo root, untouched (separate tool).
- Repo gets `git init`, a `.gitignore` (`.DS_Store`), and this spec as the first commit.

## Testing

- `tests/tests.html`: zero-dependency assertion page (green/red list) covering pure logic — every activity's question generator (shape validity, answer correctness, bounds, no immediate repeats), star rules, store round-trips including corrupt-data recovery, and needs-help flag thresholds.
- Interactive/visual behavior verified by running the site in a preview browser at the end of each implementation phase.

## Out of scope

- Backend, accounts, cross-device sync.
- Languages other than English.
- 2.5D/3D visuals (considered, rejected in favor of 2D flat).
- Wave-two topics (Geometry, Measurement, Data and graphs, Algebra thinking) — catalog placeholders only.
- Timed modes, leaderboards, or difficulty settings beyond the per-activity generator bounds.
