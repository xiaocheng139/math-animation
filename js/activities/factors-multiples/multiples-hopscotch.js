import { randInt, shuffle } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const n = randInt(2, 9);
    const correct = n * randInt(2, 9);
    const prompt = `Which of these is a multiple of ${n}?`;
    if (prev && prev.prompt === prompt) continue;
    const wrongs = new Set();
    for (const w of [correct + 1, correct - 1, correct + n + 1, correct + 2, correct - 2, correct + n - 1]) {
      if (w > 0 && w % n !== 0) wrongs.add(w);
      if (wrongs.size === 3) break;
    }
    if (wrongs.size < 3) continue;
    const hops = Array.from({ length: 5 }, (_, i) => (i + 1) * n).join(", ");
    return {
      type: "choice",
      prompt,
      choices: shuffle([
        { label: String(correct), correct: true },
        ...[...wrongs].map((w) => ({ label: String(w), correct: false })),
      ]),
      hint: `Hop by ${n}s: ${hops}… Keep hopping — do you land on one of these?`,
    };
  }
  return {
    type: "choice",
    prompt: "Which of these is a multiple of 5?",
    hint: "Hop by 5s: 5, 10, 15, 20, 25… Keep hopping — do you land on one of these?",
    choices: [
      { label: "35", correct: true },
      { label: "36", correct: false },
      { label: "34", correct: false },
      { label: "41", correct: false },
    ],
  };
}

export function mountPlay(container) {
  let a = 3;
  let b = 4;

  container.innerHTML = `
    <p class="quiz-prompt" id="mhReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>🐇 hops by <button data-t="a" data-d="-1">−</button> <b id="mhA"></b> <button data-t="a" data-d="1">+</button></label>
      <label>🐸 hops by <button data-t="b" data-d="-1">−</button> <b id="mhB"></b> <button data-t="b" data-d="1">+</button></label>
    </div>
    <div id="mhChart" style="display:grid; grid-template-columns:repeat(10, minmax(24px, 34px)); gap:3px; justify-content:center; margin-bottom:0.8rem;"></div>
    <p id="mhCommon" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Set both hoppers to meet on as FEW squares as possible. Which pair is worst at meeting?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Counting nickels is hopping by 5s: 5, 10, 15, 20… your piggy bank does hopscotch!</div>
    </div>`;

  const draw = () => {
    container.querySelector("#mhA").textContent = a;
    container.querySelector("#mhB").textContent = b;
    container.querySelector("#mhReadout").textContent = `Hopping by ${a}s and ${b}s on the 100 chart`;
    let cells = "";
    const common = [];
    for (let i = 1; i <= 100; i++) {
      const inA = i % a === 0;
      const inB = i % b === 0;
      if (inA && inB) common.push(i);
      const bg = inA && inB ? "var(--purple)" : inA ? "var(--topic)" : inB ? "var(--teal)" : "var(--topic-soft)";
      const fg = inA || inB ? "#fff" : "var(--ink-soft)";
      cells += `<span style="aspect-ratio:1; display:flex; align-items:center; justify-content:center;
        border-radius:8px; font-size:0.72rem; font-weight:bold; background:${bg}; color:${fg};">${i}</span>`;
    }
    container.querySelector("#mhChart").innerHTML = cells;
    container.querySelector("#mhCommon").textContent = common.length
      ? `Both land on: ${common.slice(0, 8).join(", ")}${common.length > 8 ? "…" : ""} — common multiples!`
      : "They never meet on this chart!";
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "a") a = Math.min(10, Math.max(2, a + delta));
    else b = Math.min(10, Math.max(2, b + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
