import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const d = randInt(2, 6);
    const n = randInt(1, d - 1);
    const mult = randInt(2, 4);
    const prompt = `Fill in the missing top number: ${n}/${d} = ?/${d * mult}`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: n * mult,
      hint: `The bottom went from ${d} to ${d * mult} — it was multiplied by ${mult}. Do the same to the top!`,
    };
  }
  return {
    type: "numeric",
    prompt: "Fill in the missing top number: 1/2 = ?/8",
    answer: 4,
    hint: "The bottom went from 2 to 8 — it was multiplied by 4. Do the same to the top!",
  };
}

const WALL_ROWS = [1, 2, 3, 4, 6, 8, 12];

export function mountPlay(container) {
  let n = 1;
  let d = 2;

  container.innerHTML = `
    <p class="quiz-prompt" id="eqReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>Top <button data-t="n" data-d="-1">−</button> <b id="eqN"></b> <button data-t="n" data-d="1">+</button></label>
      <label>Bottom <button data-t="d" data-d="-1">−</button> <b id="eqD"></b> <button data-t="d" data-d="1">+</button></label>
    </div>
    <div id="eqWall" style="max-width:560px; margin:0 auto 0.8rem; display:grid; gap:5px;"></div>
    <p id="eqMatches" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Set 1/2, then find every row that lines up with it. How many matches can you spot?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Half a sandwich cut into 2 big or 4 small pieces — same sandwich, different cuts!</div>
    </div>`;

  const draw = () => {
    container.querySelector("#eqN").textContent = n;
    container.querySelector("#eqD").textContent = d;
    container.querySelector("#eqReadout").textContent = `Where does ${n}/${d} line up?`;
    const matches = [];
    container.querySelector("#eqWall").innerHTML = WALL_ROWS.map((den) => {
      const exact = (n * den) % d === 0;
      const fill = exact ? (n * den) / d : 0;
      if (exact && den !== d && fill >= 1) matches.push(`${fill}/${den}`);
      return `<div style="display:grid; grid-template-columns:repeat(${den}, 1fr); gap:3px;">
        ${Array.from({ length: den }, (_, i) =>
          `<span style="height:30px; border-radius:7px; border:2px solid var(--topic);
            display:flex; align-items:center; justify-content:center; font-size:0.72rem; font-weight:bold;
            background:${exact && i < fill ? "var(--topic)" : "var(--topic-soft)"};
            color:${exact && i < fill ? "#fff" : "var(--topic-deep)"};">1/${den}</span>`).join("")}
      </div>`;
    }).join("");
    container.querySelector("#eqMatches").textContent = matches.length
      ? `${n}/${d} = ${matches.join(" = ")} — all the same amount!`
      : `No other row lines up exactly with ${n}/${d} on this wall.`;
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "n") n = Math.min(d, Math.max(1, n + delta));
    else { d = Math.min(12, Math.max(2, d + delta)); n = Math.min(n, d); }
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
