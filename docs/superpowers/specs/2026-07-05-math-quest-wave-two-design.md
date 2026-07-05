# Math Quest — Wave Two: Geometry, Measurement, Data, Algebra

**Date:** 2026-07-05
**Status:** Approved design, pending implementation plans
**Extends:** `2026-07-03-math-quest-website-design.md` (wave one — all conventions there still bind: vanilla ES modules, no build step, activity module contract, star rules, practice-engine behavior, kid-facing copy style, English, 2D flat, emoji icons)

## Overview

Build the four "coming soon" topics as nine activities on the existing platform. No engine changes: every activity is one module exporting `mountPlay(container)` and `generateQuestion(prev)`, registered in `js/registry.js`, tested via `checkGenerator` in `tests/generators.test.js`. Site totals grow to 23 activities / 69 stars.

Measurement uses **metric units** (cm/m, g/kg, mL/L), consistent with wave one's "1.35 meters" example.

## Topic colors

Four new color triples in `css/theme.css` plus matching `t-` classes, distinct from existing topic colors (purple/teal/coral/pink/amber) and from the red/green answer-feedback colors:

| Topic | Class | main | soft | deep |
|---|---|---|---|---|
| Geometry | `t-blue` | `#378add` | `#e6f1fb` | `#0c447c` |
| Measurement | `t-grass` | `#35a06a` | `#e3f4ea` | `#14603a` |
| Data and graphs | `t-cyan` | `#12a5c9` | `#e2f6fb` | `#075a70` |
| Algebra thinking | `t-indigo` | `#4f63d2` | `#eaedfb` | `#26337f` |

Registry entries change `color: "gray"` to the new names, gain taglines, and flip `status` to `"ready"` when each topic's first activity lands. Wave-two convention (improves on wave one): a topic's activities array lists only the activities built so far — each task appends its own entry with `load`. The registry-integrity test stays green mid-plan and kids never see a dead card; the topic's activity count simply grows as tasks land.

## Activities

### Geometry (blue) — `js/activities/geometry/`

**1. Shape safari (`shapes`, 🔷)** — "Spot the shape, count the sides"
- Play: "shape machine" — a sides stepper (3–10) draws the regular polygon as SVG and names it (triangle, quadrilateral, pentagon, hexagon, heptagon, octagon, nonagon, decagon); side and corner counts displayed. Try this: which shape looks most like a circle? Real life: a stop sign is an octagon.
- Generator: exports a `SHAPES` table (name ↔ sides, 3–10). Two variants: numeric "How many sides does a {name} have?" (also a corners phrasing; answer = sides) and choice "Which shape has {n} sides?" (4 shape-name choices, one correct). Tests recompute from the exported `SHAPES` table by parsing the prompt.

**2. Angle explorer (`angles`, 📐)** — "Sharp, square, or wide?"
- Play: fixed arm plus a rotating arm in 15° steps (15°–180°); label and color flip between acute / right / obtuse / straight, with the 90° benchmark called out. Try this: make the exact corner of a square. Real life: clock hands, doors opening.
- Generator: choice. deg ∈ {15, 30, …, 180}. Prompt "An angle measures {deg}°. What kind of angle is it?" + `renderVisual` drawing the angle. Choices: acute / right angle / obtuse / straight (one correct: <90 acute, =90 right, <180 obtuse, =180 straight). Tests parse deg and re-classify.

**3. Perimeter and area (`perimeter-area`, 🏡)** — "Fence it or fill it"
- Play: width/height steppers (2–9) on a grid rectangle; "Walk the fence" highlights the border cells and counts the perimeter; "Count the grass" fills the interior and counts area. Both numbers always shown, labeled differently. Try this: find two different rectangles with area 12. Real life: fence around the garden vs seed for the lawn.
- Generator: numeric. W, H ∈ 2..9. Variants "…What is its perimeter?" (2×(W+H)) and "…What is its area?" (W×H); prompt "A rectangle is {W} squares wide and {H} squares tall." + grid visual. Tests parse W, H, and the asked word.

### Measurement (grass) — `js/activities/measurement/`

**4. Read the ruler (`ruler`, 📏)** — "How long is it really?"
- Play: a bar slides and stretches along a 0–15 cm ruler via start/length steppers in half-cm steps; readout in cm; note explains the "not starting at 0" trick. Try this: slide the bar — does its length change? Real life: measuring your pencil.
- Generator: numeric, "broken ruler" style. Start s = k₁/2 (k₁ ∈ 0..10), length L = k₂/2 (k₂ ∈ 2..20), end = s+L ≤ 15 (all decimal-safe halves). Prompt "The bar starts at {s} cm and ends at {e} cm on the ruler. How long is the bar, in centimetres?" + ruler visual with the bar drawn between the marks. Answer = L. Fully prompt-parseable: tests recompute end − start in exact half-steps. (This supersedes the earlier read-the-end design and its ground-truth caveat — subtracting the start mark is the real curriculum skill.)

**5. Unit match-up (`units`, 🐘)** — "Pick the right unit"
- Play: items appear one at a time (ant, pencil, bus, paperclip, watermelon, bathtub, juice box…) and the kid clicks the right unit bucket (cm/m for lengths, g/kg for masses, mL/L for volumes); instant feedback, running tally. Try this: what would you measure in litres at home? Real life: nobody weighs an elephant in grams.
- Generator: exports an `ITEMS` table (name, category, sensible unit). Two variants: numeric conversions "How many {cm} are in {n} {m}?" (m→cm ×100, kg→g ×1000, L→mL ×1000; n ∈ 1..9) and choice "Which unit is best for {the mass of an elephant}?" (unit choices, one correct from `ITEMS`). Tests parse conversions arithmetically and check choices against the exported table.

### Data and graphs (cyan) — `js/activities/data-graphs/`

**6. Bar chart builder (`bar-charts`, 📊)** — "Make the bars tell the story"
- Play: four fruit categories with vote steppers (0–12); bars grow live with values on top; readout names most and least popular (ties handled: "it's a tie!"). Try this: make two fruits exactly equal. Real life: the class vote.
- Generator: numeric. Two categories with distinct counts a, b ∈ 1..12; variants "…how many MORE chose {x}?" (|a−b|) and "…how many votes in TOTAL?" (a+b). Prompt contains both numbers ("Apples got 7 votes and bananas got 4 votes…") and `renderVisual` draws the two bars. Tests parse both numbers and the variant.

**7. Pictograph party (`pictographs`, 🍎)** — "One picture, many things"
- Play: a pictograph where **each symbol stands for 2** (the key is the concept); count steppers per row render whole and half symbols. A scale toggle (2 or 5) shows how the same data shrinks/grows. Try this: show 7 with symbols worth 2. Real life: sticker charts.
- Generator: numeric. Scale s ∈ {2, 5}, symbols k ∈ 1..6. Prompt "In the picture graph, each symbol stands for {s} {things}. {Name}'s row shows {k} symbols. How many {things}?" (answer k×s) + symbol-row visual. Tests parse s and k.

### Algebra thinking (indigo) — `js/activities/algebra-thinking/`

**8. Balance scales (`balance`, ⚖️)** — "Make both sides equal"
- Play: two-pan balance SVG; left pan holds "{a} + □", right pan holds {c}; a □ stepper tilts the beam continuously and it levels exactly when balanced, with a celebration line. Try this: balance 3 + □ against 10. Real life: seesaws.
- Generator: numeric missing-number equations, three forms: "{a} + ? = {c}" (a 1..9, answer 1..9), "? − {b} = {c}" (b, c 1..9, answer b+c), "{a} × ? = {c}" (a 2..9, answer 2..9). Prompt is the equation; `renderVisual` draws the balance. Tests parse the form and solve.

**9. Pattern detective (`patterns`, 🔍)** — "What comes next?"
- Play: start (1–9) and step (2–9) steppers, plus an up/down toggle, generate a 6-term sequence drawn as growing/shrinking stairs with the numbers on the steps. Try this: make stairs that land exactly on 20. Real life: house numbers down your street.
- Generator: numeric. Arithmetic sequences with start 1..9 and step 2..9. Ascending: terms start, start+step, … Descending: first term = start + 5×step, then subtract step each time (positive by construction). Show 4 terms, ask the 5th: "What comes next: 3, 6, 9, 12, __?". Tests parse the four terms, assert a constant difference, and check answer = last term + difference.

## Testing

- Each activity adds exactly one `checkGenerator` entry; suite grows 52 → 61.
- All generators are prompt-parseable: tests verify answer correctness by re-deriving it from the prompt (and from exported tables for `shapes`/`units`).
- The registry-integrity test (every ready topic's activities loadable) already guards the flip-status convention.
- Browser verification per task as in waves one–two; each plan ends with a sweep (all new activities' practice rounds, star totals — dashboard shows "of 69" when complete — console clean, tablet reflow).

## Implementation plans

- **Plan 4:** Geometry (3) + Measurement (2) — 5 tasks + sweep folded into last task.
- **Plan 5:** Data and graphs (2) + Algebra thinking (2) — 4 tasks, final task includes the wave-two sweep.
- Deployment: pushing to `main` auto-deploys via the existing Pages workflow; final sweep re-runs the live-site test page.

## Out of scope (wave three candidates)

- Clock reading / telling time, symmetry, line plots, function machines.
- Imperial units or a unit-system toggle.
- The wave-one deferred minors and reviewer recommendations (deep import validation, shared `pickWrongs` helper) — unless an implementer touches those exact lines anyway.
