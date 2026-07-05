import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    let prompt, answer;
    if (Math.random() < 0.5) {
      const a = randInt(0, 8);
      prompt = `What number is exactly halfway between ${a} and ${a + 1}?`;
      answer = (10 * a + 5) / 10;
    } else {
      const a = randInt(0, 8);
      const t = randInt(0, 8);
      prompt = `What number is one tenth more than ${a}.${t}?`;
      answer = (10 * a + t + 1) / 10;
    }
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer,
      hint: `Zoom in! Between two whole numbers there are ten little steps: .1, .2, .3 … Type your answer with a dot, like 3.5`,
    };
  }
  return {
    type: "numeric",
    prompt: "What number is exactly halfway between 3 and 4?",
    answer: 3.5,
    hint: "Zoom in! Between 3 and 4 there are ten little steps: 3.1, 3.2 … halfway is the fifth step. Type it like 3.5",
  };
}

export function mountPlay(container) {
  let whole = 3;
  let tenth = null;

  container.innerHTML = `
    <p class="quiz-prompt" id="nzReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; margin-bottom:1rem;">
      <label>Zoom between <button data-d="-1">−</button> <b id="nzW"></b> and <b id="nzW2"></b> <button data-d="1">+</button></label>
    </div>
    <div id="nzTenths" style="display:grid; grid-template-columns:repeat(11, 1fr); gap:3px; max-width:560px; margin:0 auto 0.6rem;"></div>
    <div id="nzHundredths" style="display:grid; grid-template-columns:repeat(11, 1fr); gap:3px; max-width:560px; margin:0 auto 0.8rem;"></div>
    <p id="nzNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Tap 3.7, then find 3.75 hiding between 3.7 and 3.8!</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        You're not just "about 1 meter" tall — zoom in and you're 1.35 meters exactly!</div>
    </div>`;

  const tick = (label, highlight, clickable) =>
    `<button ${clickable ? `data-tenth="${label}"` : "disabled"} style="padding:0.45rem 0.1rem; font-size:0.7rem;
      border-radius:8px; border:2px solid ${highlight ? "var(--topic)" : "var(--line)"};
      background:${highlight ? "var(--topic-soft)" : "var(--card)"}; color:${highlight ? "var(--topic-deep)" : "var(--ink-soft)"};
      font-weight:${highlight ? "bold" : "normal"};">${label}</button>`;

  const draw = () => {
    container.querySelector("#nzW").textContent = whole;
    container.querySelector("#nzW2").textContent = whole + 1;
    container.querySelector("#nzReadout").textContent = tenth === null
      ? `Ten steps hide between ${whole} and ${whole + 1}`
      : `And ten MORE steps hide between ${tenth.toFixed(1)} and ${(Math.round(tenth * 10) + 1) / 10}!`;
    container.querySelector("#nzTenths").innerHTML = Array.from({ length: 11 }, (_, i) => {
      const value = (10 * whole + i) / 10;
      return tick(i === 10 ? String(whole + 1) : value.toFixed(1), tenth !== null && value === tenth, i < 10);
    }).join("");
    container.querySelector("#nzHundredths").innerHTML = tenth === null
      ? `<span style="grid-column:1/-1; text-align:center; color:var(--ink-soft); font-size:0.85rem;">Tap a number above to zoom in even deeper 🔍</span>`
      : Array.from({ length: 11 }, (_, i) => {
          const cents = Math.round(tenth * 100) + i;
          return tick((cents / 100).toFixed(2), false, false);
        }).join("");
    container.querySelector("#nzNote").textContent = tenth === null
      ? "Every little step is one tenth (0.1)."
      : "Every tiny step down here is one hundredth (0.01)!";
  };

  const onClick = (e) => {
    const zoomBtn = e.target.closest("button[data-d]");
    if (zoomBtn) {
      whole = Math.min(8, Math.max(0, whole + Number(zoomBtn.dataset.d)));
      tenth = null;
      draw();
      return;
    }
    const tenthBtn = e.target.closest("button[data-tenth]");
    if (tenthBtn) {
      tenth = Number(tenthBtn.dataset.tenth);
      draw();
    }
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
