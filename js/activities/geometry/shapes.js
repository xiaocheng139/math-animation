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
