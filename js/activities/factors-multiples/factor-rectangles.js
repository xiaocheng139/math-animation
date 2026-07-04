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
