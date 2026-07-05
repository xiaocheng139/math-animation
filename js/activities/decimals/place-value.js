import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const h = randInt(1, 9);
    const t = randInt(0, 9);
    const o = randInt(0, 9);
    const prompt = `What number is ${h} hundreds + ${t} tens + ${o} ones?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: 100 * h + 10 * t + o,
      hint: `Write them in order: hundreds first, then tens, then ones — ${h}, then ${t}, then ${o}.`,
    };
  }
  return {
    type: "numeric",
    prompt: "What number is 3 hundreds + 4 tens + 7 ones?",
    answer: 347,
    hint: "Write them in order: hundreds first, then tens, then ones — 3, then 4, then 7.",
  };
}

export function mountPlay(container) {
  let h = 3, t = 4, o = 7;

  container.innerHTML = `
    <p class="quiz-prompt" id="pvReadout"></p>
    <div style="display:flex; justify-content:center; gap:1.6rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>Hundreds <button data-t="h" data-d="-1">−</button> <b id="pvH"></b> <button data-t="h" data-d="1">+</button></label>
      <label>Tens <button data-t="t" data-d="-1">−</button> <b id="pvT"></b> <button data-t="t" data-d="1">+</button></label>
      <label>Ones <button data-t="o" data-d="-1">−</button> <b id="pvO"></b> <button data-t="o" data-d="1">+</button></label>
    </div>
    <div id="pvBlocks" style="display:flex; gap:1.4rem; justify-content:center; align-items:flex-end; flex-wrap:wrap; margin-bottom:0.8rem;"></div>
    <p id="pvSum" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Make 500 using ZERO tens and zero ones. Now make 499 — what changed?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Craft sticks come in bundles of 100 and 10 — count bundles first, loose sticks last!</div>
    </div>`;

  const draw = () => {
    container.querySelector("#pvH").textContent = h;
    container.querySelector("#pvT").textContent = t;
    container.querySelector("#pvO").textContent = o;
    const total = 100 * h + 10 * t + o;
    container.querySelector("#pvReadout").textContent = `You built ${total}!`;
    const hundred = `<div style="width:56px; height:56px; border-radius:8px; background:var(--topic);
      color:#fff; display:flex; align-items:center; justify-content:center; font-weight:bold; font-size:0.8rem;">100</div>`;
    const ten = `<div style="width:16px; height:56px; border-radius:6px; background:var(--topic);
      opacity:0.75;"></div>`;
    const one = `<div style="width:14px; height:14px; border-radius:4px; background:var(--topic);
      opacity:0.55;"></div>`;
    container.querySelector("#pvBlocks").innerHTML = `
      <div style="display:flex; gap:5px; flex-wrap:wrap; max-width:200px;">${hundred.repeat(h)}</div>
      <div style="display:flex; gap:5px;">${ten.repeat(t)}</div>
      <div style="display:grid; grid-template-columns:repeat(3, 14px); gap:4px;">${one.repeat(o)}</div>`;
    container.querySelector("#pvSum").textContent =
      `${h} × 100 + ${t} × 10 + ${o} × 1 = ${total}`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "h") h = Math.min(9, Math.max(0, h + delta));
    else if (btn.dataset.t === "t") t = Math.min(9, Math.max(0, t + delta));
    else o = Math.min(9, Math.max(0, o + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
