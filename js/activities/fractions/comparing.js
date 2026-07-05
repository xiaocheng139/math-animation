import { randInt, shuffle } from "../../quiz.js";

function randomFraction() {
  const den = randInt(2, 10);
  return { num: randInt(1, den - 1), den };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 60; tries++) {
    const fractions = [randomFraction(), randomFraction(), randomFraction()];
    const labels = fractions.map((f) => `${f.num}/${f.den}`);
    if (new Set(labels).size !== 3) continue;
    const values = fractions.map((f) => f.num / f.den);
    if (new Set(values).size !== 3) continue;
    const prompt = `Which fraction is the biggest? (${labels.join(" or ")})`;
    if (prev && prev.prompt === prompt) continue;
    const max = Math.max(...values);
    return {
      type: "choice",
      prompt,
      choices: shuffle(fractions.map((f, i) => ({
        label: labels[i],
        correct: values[i] === max,
      }))),
      hint: `Picture each one as a chocolate bar. Which bar is filled the furthest?`,
    };
  }
  return {
    type: "choice",
    prompt: "Which fraction is the biggest? (3/4 or 2/3 or 1/2)",
    hint: "Picture each one as a chocolate bar. Which bar is filled the furthest?",
    choices: [
      { label: "3/4", correct: true },
      { label: "2/3", correct: false },
      { label: "1/2", correct: false },
    ],
  };
}

export function mountPlay(container) {
  let a = { num: 3, den: 4 };
  let b = { num: 2, den: 3 };

  container.innerHTML = `
    <p class="quiz-prompt" id="cpReadout"></p>
    <div id="cpBars" style="max-width:520px; margin:0 auto 1rem; display:grid; gap:1rem;"></div>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Can you make the two bars EXACTLY equal with different bottom numbers?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        You eat 3/4 of a pizza, your friend eats 2/3 of the same size pizza. The bars show who ate more!</div>
    </div>`;

  const barRow = (id, f, color) => `
    <div>
      <div style="display:flex; align-items:center; gap:0.7rem; margin-bottom:0.3rem;">
        <span style="min-width:3rem; font-weight:bold; color:${color};">${f.num}/${f.den}</span>
        <label style="font-size:0.85rem;">top <button data-f="${id}" data-t="n" data-d="-1">−</button>
          <button data-f="${id}" data-t="n" data-d="1">+</button></label>
        <label style="font-size:0.85rem;">bottom <button data-f="${id}" data-t="d" data-d="-1">−</button>
          <button data-f="${id}" data-t="d" data-d="1">+</button></label>
      </div>
      <div style="display:grid; grid-template-columns:repeat(${f.den}, 1fr); gap:3px;">
        ${Array.from({ length: f.den }, (_, i) =>
          `<span style="height:34px; border-radius:7px; border:2px solid ${color};
            background:${i < f.num ? color : "transparent"};"></span>`).join("")}
      </div>
    </div>`;

  const draw = () => {
    const va = a.num / a.den;
    const vb = b.num / b.den;
    container.querySelector("#cpReadout").textContent =
      va === vb ? `${a.num}/${a.den} = ${b.num}/${b.den} — exactly equal!`
        : va > vb
          ? `${a.num}/${a.den} is bigger than ${b.num}/${b.den}`
          : `${b.num}/${b.den} is bigger than ${a.num}/${a.den}`;
    container.querySelector("#cpBars").innerHTML =
      barRow("a", a, "var(--topic)") + barRow("b", b, "var(--teal)");
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-f]");
    if (!btn) return;
    const f = btn.dataset.f === "a" ? a : b;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "n") f.num = Math.min(f.den, Math.max(1, f.num + delta));
    else { f.den = Math.min(12, Math.max(2, f.den + delta)); f.num = Math.min(f.num, f.den); }
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
