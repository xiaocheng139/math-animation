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
