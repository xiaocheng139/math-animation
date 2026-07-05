import { randInt } from "../../quiz.js";

function rulerVisual(start, end) {
  return (el) => {
    const scale = 24;
    const x0 = 20;
    let ticks = "";
    for (let c = 0; c <= 15; c++) {
      ticks += `<line x1="${x0 + c * scale}" y1="34" x2="${x0 + c * scale}" y2="52" stroke="var(--ink)" stroke-width="2"/>
        <text x="${x0 + c * scale}" y="66" font-size="10" text-anchor="middle" fill="var(--ink-soft)">${c}</text>`;
      if (c < 15) {
        ticks += `<line x1="${x0 + c * scale + scale / 2}" y1="42" x2="${x0 + c * scale + scale / 2}" y2="52" stroke="var(--ink-soft)" stroke-width="1.5"/>`;
      }
    }
    el.innerHTML = `<svg viewBox="0 0 400 74" width="100%" style="max-width:430px;" aria-hidden="true">
      <rect x="${x0}" y="34" width="${15 * scale}" height="20" fill="var(--card)" stroke="var(--ink)" stroke-width="2" rx="3"/>
      ${ticks}
      <rect x="${x0 + start * scale}" y="14" width="${(end - start) * scale}" height="14" rx="7" fill="var(--topic)"/>
    </svg>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const startHalves = randInt(0, 10);
    const lengthHalves = randInt(2, 20);
    if (startHalves + lengthHalves > 30) continue;
    const start = startHalves / 2;
    const length = lengthHalves / 2;
    const end = (startHalves + lengthHalves) / 2;
    const prompt = `The bar starts at ${start} cm and ends at ${end} cm on the ruler. How long is the bar, in centimetres?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      renderVisual: rulerVisual(start, end),
      answer: length,
      hint: `Length is the gap between the marks: ${end} take away ${start}. (Type halves with a dot, like 7.5)`,
    };
  }
  return {
    type: "numeric",
    prompt: "The bar starts at 2 cm and ends at 9.5 cm on the ruler. How long is the bar, in centimetres?",
    renderVisual: rulerVisual(2, 9.5),
    answer: 7.5,
    hint: "Length is the gap between the marks: 9.5 take away 2. (Type halves with a dot, like 7.5)",
  };
}

export function mountPlay(container) {
  let startHalves = 4;
  let lengthHalves = 11;

  container.innerHTML = `
    <p class="quiz-prompt" id="ruReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:0.8rem;">
      <label>Starts at <button data-t="s" data-d="-1">−</button> <b id="ruS"></b> <button data-t="s" data-d="1">+</button></label>
      <label>Length <button data-t="l" data-d="-1">−</button> <b id="ruL"></b> <button data-t="l" data-d="1">+</button></label>
    </div>
    <div id="ruRuler" style="display:flex; justify-content:center; margin-bottom:0.6rem;"></div>
    <p id="ruNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Slide the bar so it starts at 3. Did its length change? Why not?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Measure your pencil! Line it up anywhere on the ruler — the length is the gap between the ends.</div>
    </div>`;

  const draw = () => {
    if (startHalves + lengthHalves > 30) startHalves = 30 - lengthHalves;
    const start = startHalves / 2;
    const length = lengthHalves / 2;
    const end = (startHalves + lengthHalves) / 2;
    container.querySelector("#ruS").textContent = `${start} cm`;
    container.querySelector("#ruL").textContent = `${length} cm`;
    container.querySelector("#ruReadout").textContent =
      `From ${start} cm to ${end} cm — the bar is ${length} cm long`;
    rulerVisual(start, end)(container.querySelector("#ruRuler"));
    container.querySelector("#ruNote").textContent =
      start === 0 ? "Starting at 0 makes reading easy — the end mark IS the length."
        : "Not starting at 0? No problem: end mark take away start mark.";
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "s") startHalves = Math.min(30 - lengthHalves, Math.max(0, startHalves + delta));
    else lengthHalves = Math.min(Math.min(20, 30 - startHalves), Math.max(2, lengthHalves + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
