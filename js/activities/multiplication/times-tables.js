import { randInt, shuffle } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const a = randInt(2, 9);
    const b = randInt(2, 9);
    const prompt = `What is ${a} × ${b}?`;
    if (prev && prev.prompt === prompt) continue;
    const correct = a * b;
    const wrongs = new Set();
    for (const w of [correct + b, correct - b, correct + a, (a + 1) * b, a * (b + 1), correct + 1]) {
      if (w > 0 && w !== correct) wrongs.add(w);
      if (wrongs.size === 3) break;
    }
    const skip = Array.from({ length: a }, (_, i) => (i + 1) * b).join(", ");
    return {
      type: "choice",
      prompt,
      choices: shuffle([
        { label: String(correct), correct: true },
        ...[...wrongs].map((w) => ({ label: String(w), correct: false })),
      ]),
      hint: `Count by ${b}s: ${skip}`,
    };
  }
  return {
    type: "choice", prompt: "What is 2 × 2?", hint: "Count by 2s: 2, 4",
    choices: [{ label: "4", correct: true }, { label: "6", correct: false }, { label: "2", correct: false }],
  };
}

export function mountPlay(container) {
  let groups = 4;
  let perGroup = 6;

  container.innerHTML = `
    <p class="quiz-prompt" id="ttReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>Groups <button data-t="g" data-d="-1">−</button> <b id="ttG"></b> <button data-t="g" data-d="1">+</button></label>
      <label>In each <button data-t="p" data-d="-1">−</button> <b id="ttP"></b> <button data-t="p" data-d="1">+</button></label>
    </div>
    <div id="ttGroups" style="display:flex; flex-wrap:wrap; gap:0.8rem; justify-content:center; margin-bottom:1rem;"></div>
    <p style="text-align:center; color:var(--ink-soft);" id="ttSkip"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Can you find two different ways to make 24?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Sticker packs! 4 packs with 6 stickers each — how many stickers altogether?</div>
    </div>`;

  const draw = () => {
    container.querySelector("#ttG").textContent = groups;
    container.querySelector("#ttP").textContent = perGroup;
    container.querySelector("#ttReadout").textContent =
      `${groups} groups of ${perGroup} = ${groups * perGroup}`;
    container.querySelector("#ttSkip").textContent =
      "Skip count: " + Array.from({ length: groups }, (_, i) => (i + 1) * perGroup).join(" → ");
    container.querySelector("#ttGroups").innerHTML = Array.from({ length: groups }, () =>
      `<div style="background:var(--topic-soft); border-radius:14px; padding:8px; display:grid;
        grid-template-columns: repeat(${Math.min(perGroup, 5)}, 16px); gap:5px;">
        ${`<span style="width:16px;height:16px;border-radius:50%;background:var(--topic);"></span>`.repeat(perGroup)}
      </div>`
    ).join("");
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "g") groups = Math.min(10, Math.max(1, groups + delta));
    else perGroup = Math.min(10, Math.max(1, perGroup + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
