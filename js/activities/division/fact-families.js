import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const c = a * b;
    const divisor = Math.random() < 0.5 ? a : b;
    const prompt = `${a} × ${b} = ${c}. So ${c} ÷ ${divisor} = ?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: c / divisor,
      hint: `Same fact family! ${a}, ${b}, and ${c} stick together: if ${a} × ${b} = ${c}, then ${c} ÷ ${divisor} is the other number.`,
    };
  }
  return {
    type: "numeric",
    prompt: "3 × 4 = 12. So 12 ÷ 3 = ?",
    answer: 4,
    hint: "Same fact family! 3, 4, and 12 stick together: if 3 × 4 = 12, then 12 ÷ 3 is the other number.",
  };
}

export function mountPlay(container) {
  let a = 3;
  let b = 4;

  container.innerHTML = `
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>First <button data-t="a" data-d="-1">−</button> <b id="ffA"></b> <button data-t="a" data-d="1">+</button></label>
      <label>Second <button data-t="b" data-d="-1">−</button> <b id="ffB"></b> <button data-t="b" data-d="1">+</button></label>
    </div>
    <div style="display:flex; justify-content:center; margin-bottom:1rem;">
      <div id="ffTri" style="width:220px; height:170px; background:var(--topic-soft);
        clip-path:polygon(50% 0, 100% 100%, 0 100%); position:relative;
        font-size:1.5rem; font-weight:bold;">
        <span id="ffTop" style="position:absolute; top:12px; left:50%; transform:translateX(-50%); color:var(--topic-deep);"></span>
        <span id="ffL" style="position:absolute; bottom:10px; left:34px;"></span>
        <span id="ffR" style="position:absolute; bottom:10px; right:34px;"></span>
        <span style="position:absolute; top:64px; left:50%; transform:translateX(-50%); font-size:0.85rem; color:var(--ink-soft);">× and ÷</span>
      </div>
    </div>
    <div id="ffFacts" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(140px, 1fr)); gap:0.6rem; max-width:560px; margin:0 auto; text-align:center; font-size:1.15rem;"></div>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Make the two bottom numbers the same. How many different facts are left?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        3 bags with 4 apples each is 12 apples. Pouring 12 apples back into 3 bags? That's division undoing multiplication!</div>
    </div>`;

  const draw = () => {
    const c = a * b;
    container.querySelector("#ffA").textContent = a;
    container.querySelector("#ffB").textContent = b;
    container.querySelector("#ffTop").textContent = c;
    container.querySelector("#ffL").textContent = a;
    container.querySelector("#ffR").textContent = b;
    const fact = (text) =>
      `<div style="background:var(--topic-soft); color:var(--topic-deep); border-radius:12px; padding:0.5rem;">${text}</div>`;
    const facts = a === b
      ? [`${a} × ${b} = ${c}`, `${c} ÷ ${a} = ${b}`]
      : [`${a} × ${b} = ${c}`, `${b} × ${a} = ${c}`, `${c} ÷ ${a} = ${b}`, `${c} ÷ ${b} = ${a}`];
    container.querySelector("#ffFacts").innerHTML = facts.map(fact).join("");
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "a") a = Math.min(9, Math.max(2, a + delta));
    else b = Math.min(9, Math.max(2, b + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
