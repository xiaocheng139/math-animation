import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const size = randInt(3, 9);
    const cartons = randInt(2, 9);
    const left = randInt(1, size - 1);
    const total = size * cartons + left;
    const prompt = `You have ${total} eggs. Each carton holds ${size}. How many eggs are left over after you fill as many cartons as you can?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: left,
      hint: `${cartons} full cartons hold ${size * cartons} eggs. How many more do you have than ${size * cartons}?`,
    };
  }
  return {
    type: "numeric",
    prompt: "You have 20 eggs. Each carton holds 6. How many eggs are left over after you fill as many cartons as you can?",
    answer: 2,
    hint: "3 full cartons hold 18 eggs. How many more do you have than 18?",
  };
}

export function mountPlay(container) {
  let eggs = 20;

  container.innerHTML = `
    <p class="quiz-prompt" id="rmReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; margin-bottom:1rem;">
      <label>Eggs <button data-d="-1">−</button> <b id="rmE"></b> <button data-d="1">+</button></label>
    </div>
    <div id="rmCartons" style="display:flex; flex-wrap:wrap; gap:0.9rem; justify-content:center; align-items:center; margin-bottom:0.8rem;"></div>
    <p id="rmNote" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Find a number of eggs that fills every carton perfectly — remainder zero!</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Egg cartons hold 6. With 20 eggs you fill 3 cartons and carry 2 loose ones very, very carefully.</div>
    </div>`;

  const draw = () => {
    const full = Math.floor(eggs / 6);
    const left = eggs % 6;
    container.querySelector("#rmE").textContent = eggs;
    container.querySelector("#rmReadout").textContent = `${eggs} ÷ 6 = ${full} R${left}`;
    const carton = `<div style="background:var(--topic-soft); border-radius:12px; padding:8px;
      display:grid; grid-template-columns:repeat(3, 1.5rem); gap:4px; font-size:1.1rem;">${"🥚".repeat(6)}</div>`;
    const loose = left
      ? `<div style="font-size:1.3rem; letter-spacing:4px;">${"🥚".repeat(left)}</div>` : "";
    container.querySelector("#rmCartons").innerHTML = carton.repeat(full) + loose;
    container.querySelector("#rmNote").textContent = left
      ? `${full} full cartons, ${left} left over — that's the remainder!`
      : `${full} full cartons, nothing left over. Perfect packing!`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-d]");
    if (!btn) return;
    eggs = Math.min(40, Math.max(1, eggs + Number(btn.dataset.d)));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
