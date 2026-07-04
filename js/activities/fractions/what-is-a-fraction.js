import { randInt, shuffle } from "../../quiz.js";

function barVisual(pieces, shaded) {
  return (el) => {
    el.innerHTML = `<div style="display:grid; grid-template-columns:repeat(${pieces}, minmax(18px, 44px));
      gap:3px; max-width:420px;">${Array.from({ length: pieces }, (_, i) =>
        `<span style="height:38px; border-radius:8px; background:${
          i < shaded ? "var(--topic, var(--coral))" : "var(--topic-soft, var(--coral-soft))"
        }; border:2px solid var(--topic, var(--coral));"></span>`).join("")}</div>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const pieces = randInt(2, 12);
    const shaded = randInt(1, pieces - 1);
    const prompt = `The chocolate bar has ${pieces} equal pieces. ${shaded} of them are shaded. What fraction is shaded?`;
    if (prev && prev.prompt === prompt) continue;
    const correct = `${shaded}/${pieces}`;
    const wrongs = new Set();
    for (const w of [
      `${pieces}/${shaded}`,
      `${pieces - shaded}/${pieces}`,
      `${shaded}/${pieces + 1}`,
      `${shaded + 1}/${pieces}`,
      `${shaded}/${pieces - 1}`,
    ]) {
      if (w !== correct) wrongs.add(w);
      if (wrongs.size === 3) break;
    }
    if (wrongs.size < 3) continue;
    return {
      type: "choice",
      prompt,
      renderVisual: barVisual(pieces, shaded),
      choices: shuffle([
        { label: correct, correct: true },
        ...[...wrongs].map((w) => ({ label: w, correct: false })),
      ]),
      hint: `Count the shaded pieces (top number), then ALL the pieces (bottom number).`,
    };
  }
  return {
    type: "choice",
    prompt: "The chocolate bar has 4 equal pieces. 3 of them are shaded. What fraction is shaded?",
    renderVisual: barVisual(4, 3),
    hint: "Count the shaded pieces (top number), then ALL the pieces (bottom number).",
    choices: [
      { label: "3/4", correct: true },
      { label: "4/3", correct: false },
      { label: "1/4", correct: false },
      { label: "3/5", correct: false },
    ],
  };
}

export function mountPlay(container) {
  let pieces = 4;
  let shaded = 3;

  container.innerHTML = `
    <p class="quiz-prompt" id="wfReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>Pieces <button data-t="p" data-d="-1">−</button> <b id="wfP"></b> <button data-t="p" data-d="1">+</button></label>
      <label>Shaded <button data-t="s" data-d="-1">−</button> <b id="wfS"></b> <button data-t="s" data-d="1">+</button></label>
    </div>
    <div id="wfBar" style="display:flex; justify-content:center; margin-bottom:0.8rem;"></div>
    <p id="wfNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Shade ALL the pieces. What fraction is that? (Hint: it's the whole bar!)</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Pizza night! 8 slices, you eat 3 — you ate 3/8 of the pizza.</div>
    </div>`;

  const draw = () => {
    shaded = Math.min(shaded, pieces);
    container.querySelector("#wfP").textContent = pieces;
    container.querySelector("#wfS").textContent = shaded;
    container.querySelector("#wfReadout").textContent =
      `${shaded}/${pieces} of the bar is shaded`;
    container.querySelector("#wfBar").innerHTML =
      `<div style="display:grid; grid-template-columns:repeat(${pieces}, minmax(20px, 52px)); gap:4px; width:100%; max-width:520px;">
        ${Array.from({ length: pieces }, (_, i) =>
          `<span style="height:46px; border-radius:9px; background:${
            i < shaded ? "var(--topic)" : "var(--topic-soft)"
          }; border:2px solid var(--topic);"></span>`).join("")}
      </div>`;
    container.querySelector("#wfNote").textContent =
      shaded === pieces ? "The whole bar — that's 1 whole!" :
      pieces === 2 && shaded === 1 ? "One of two pieces — that's a half!" :
      `Top number: pieces you took. Bottom number: pieces in total.`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "p") pieces = Math.min(12, Math.max(2, pieces + delta));
    else shaded = Math.min(pieces, Math.max(0, shaded + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
