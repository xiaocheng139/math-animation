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
