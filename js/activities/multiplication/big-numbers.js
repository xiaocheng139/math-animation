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
