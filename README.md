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
