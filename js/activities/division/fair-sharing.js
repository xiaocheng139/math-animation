import { randInt } from "../../quiz.js";

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const friends = randInt(2, 9);
    const each = randInt(2, 9);
    const total = friends * each;
    const prompt = `Share ${total} cookies among ${friends} friends. How many cookies does each friend get?`;
    if (prev && prev.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      answer: each,
      hint: `${friends} × ? = ${total}. Deal them out one at a time: everyone gets one cookie each round!`,
    };
  }
  return {
    type: "numeric",
    prompt: "Share 12 cookies among 3 friends. How many cookies does each friend get?",
    answer: 4,
    hint: "3 × ? = 12. Deal them out one at a time: everyone gets one cookie each round!",
  };
}

export function mountPlay(container) {
  let cookies = 12;
  let friends = 3;

  container.innerHTML = `
    <p class="quiz-prompt" id="fsReadout"></p>
    <div style="display:flex; justify-content:center; gap:2rem; flex-wrap:wrap; margin-bottom:1rem;">
      <label>Cookies <button data-t="c" data-d="-1">−</button> <b id="fsC"></b> <button data-t="c" data-d="1">+</button></label>
      <label>Friends <button data-t="f" data-d="-1">−</button> <b id="fsF"></b> <button data-t="f" data-d="1">+</button></label>
    </div>
    <div id="fsPlates" style="display:flex; flex-wrap:wrap; gap:0.9rem; justify-content:center; margin-bottom:0.8rem;"></div>
    <p id="fsLeft" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        Set 13 cookies and 4 friends. Is that fair? What could you do with the extras?</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Snack time! 12 cookies, 3 friends — deal them out like cards so nobody complains.</div>
    </div>`;

  const draw = () => {
    const each = Math.floor(cookies / friends);
    const left = cookies % friends;
    container.querySelector("#fsC").textContent = cookies;
    container.querySelector("#fsF").textContent = friends;
    container.querySelector("#fsReadout").textContent =
      `${cookies} cookies ÷ ${friends} friends = ${each} each` + (left ? ` (${left} left over)` : "");
    container.querySelector("#fsPlates").innerHTML = Array.from({ length: friends }, () =>
      `<div style="background:var(--topic-soft); border-radius:50%; width:110px; height:110px;
        display:flex; flex-wrap:wrap; align-items:center; justify-content:center; gap:2px;
        font-size:${each > 8 ? "0.8rem" : "1.05rem"}; padding:10px;">${"🍪".repeat(each) || "…"}</div>`
    ).join("");
    container.querySelector("#fsLeft").textContent = left
      ? `${"🍪".repeat(left)} ${left} left over — not enough for another fair round!`
      : "Everyone got the same. Fair!";
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-t]");
    if (!btn) return;
    const delta = Number(btn.dataset.d);
    if (btn.dataset.t === "c") cookies = Math.min(36, Math.max(1, cookies + delta));
    else friends = Math.min(6, Math.max(2, friends + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
