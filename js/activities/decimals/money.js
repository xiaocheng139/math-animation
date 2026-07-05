import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const d = randInt(0, 5);
    const t = randInt(0, 9);
    const p = randInt(0, 9);
    if (d + t + p === 0) continue;
    const prompt = `${d} × $1, ${t} × 10¢, ${p} × 1¢ — how much money is that, in dollars? (type it like 1.35)`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: (100 * d + 10 * t + p) / 100,
      hint: `Dollars go before the dot. Dimes are tenths, pennies are hundredths: $${d}.${t}${p}`,
    };
  }
  return {
    type: "numeric",
    prompt: "1 × $1, 3 × 10¢, 5 × 1¢ — how much money is that, in dollars? (type it like 1.35)",
    answer: 1.35,
    hint: "Dollars go before the dot. Dimes are tenths, pennies are hundredths: $1.35",
  };
}

export function mountPlay(container) {
  let dollars = 1, dimes = 3, pennies = 5;

  container.innerHTML = `
    <p class="quiz-prompt" id="mnReadout"></p>
    <div style="display:flex; justify-content:center; gap:0.7rem; flex-wrap:wrap; margin-bottom:1rem;">
      <button data-add="d">+ $1 💵</button>
      <button data-add="t">+ 10¢ 🪙</button>
      <button data-add="p">+ 1¢ 🟤</button>
      <button data-add="clear">Empty the purse</button>
    </div>
    <div id="mnPurse" style="display:flex; gap:1.2rem; justify-content:center; flex-wrap:wrap; margin-bottom:0.8rem; font-size:1.3rem;"></div>
    <p id="mnPlace" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Make exactly $2.07 — careful, there are no dimes in it!</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Bake sale! A cookie costs $1.35 — one dollar, three dimes, five pennies. Decimals ARE money!</div>
    </div>`;

  const draw = () => {
    const cents = 100 * dollars + 10 * dimes + pennies;
    const label = `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
    container.querySelector("#mnReadout").textContent = `Your purse holds ${label}`;
    container.querySelector("#mnPurse").innerHTML = `
      <span>${"💵".repeat(dollars) || "—"}</span>
      <span>${"🪙".repeat(dimes) || "—"}</span>
      <span>${"🟤".repeat(pennies) || "—"}</span>`;
    container.querySelector("#mnPlace").textContent =
      `${dollars} ones . ${dimes} tenths ${pennies} hundredths → ${label}`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-add]");
    if (!btn) return;
    const kind = btn.dataset.add;
    if (kind === "clear") { dollars = 0; dimes = 0; pennies = 0; }
    else if (kind === "d") dollars = Math.min(9, dollars + 1);
    else if (kind === "t") dimes = Math.min(9, dimes + 1);
    else pennies = Math.min(9, pennies + 1);
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
