import { randInt } from "../../quiz.js";
import { termAt } from "./shared.js";

function visual(start, step, position) {
  return (el) => {
    const answer = termAt(start, step, position);
    el.innerHTML = `<div class="sequence-formula" aria-hidden="true">
      <span>start<br><b>${start}</b></span><span>+</span><span>jumps<br><b>${position - 1}</b></span><span>x</span><span>hop size<br><b>${step}</b></span><span>=</span><span>term ${position}<br><b>${answer}</b></span>
    </div>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const start = randInt(2, 30);
    const step = randInt(2, 9);
    const position = randInt(12, 40);
    const prompt = `The sequence starts at ${start} and adds ${step} each time. What is the ${position}th number?`;
    if (prev?.prompt === prompt) continue;
    return {
      type: "numeric", prompt, renderVisual: visual(start, step, position),
      answer: termAt(start, step, position),
      hint: `Do not make ${position} jumps. Term ${position} means ${position - 1} jumps: ${start} + (${position - 1} x ${step}).`,
    };
  }
  return {
    type: "numeric", prompt: "The sequence starts at 10 and adds 3 each time. What is the 30th number?",
    renderVisual: visual(10, 3, 30), answer: 97,
    hint: "Do not make 30 jumps. Term 30 means 29 jumps: 10 + (29 x 3).",
  };
}

export function mountPlay(container) {
  let start = 10;
  let step = 3;
  let position = 30;
  container.innerHTML = `
    <p class="quiz-prompt" id="ftReadout"></p>
    <div class="sequence-controls">
      <label>Start <button data-t="start" data-d="-1" aria-label="Lower the start">-</button> <b id="ftStart"></b> <button data-t="start" data-d="1" aria-label="Raise the start">+</button></label>
      <label>Hop <button data-t="step" data-d="-1" aria-label="Make the hop smaller">-</button> <b id="ftStep"></b> <button data-t="step" data-d="1" aria-label="Make the hop bigger">+</button></label>
      <label>Term <button data-t="position" data-d="-1" aria-label="Choose an earlier term">-</button> <b id="ftPosition"></b> <button data-t="position" data-d="1" aria-label="Choose a later term">+</button></label>
    </div>
    <div class="sequence-formula" id="ftFormula"></div>
    <p class="sequence-note" id="ftNote"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">Try this</span>Change term 30 to term 31. What changes: the start, the hop, or the jumps?</div>
      <div class="chip life"><span class="chip-label">Real life</span>At 3 extra points per level, this finds a score far away without drawing every level.</div>
    </div>`;
  const draw = () => {
    const answer = termAt(start, step, position);
    container.querySelector("#ftStart").textContent = start;
    container.querySelector("#ftStep").textContent = `+${step}`;
    container.querySelector("#ftPosition").textContent = position;
    container.querySelector("#ftReadout").textContent = `What is term ${position}?`;
    visual(start, step, position)(container.querySelector("#ftFormula"));
    container.querySelector("#ftNote").textContent = `Term ${position} is not ${position} jumps. It is ${position - 1} jumps from the first term, so the answer is ${answer}.`;
  };
  const onClick = (event) => {
    const button = event.target.closest("button[data-t]");
    if (!button) return;
    const delta = Number(button.dataset.d);
    if (button.dataset.t === "start") start = Math.max(1, Math.min(30, start + delta));
    if (button.dataset.t === "step") step = Math.max(1, Math.min(10, step + delta));
    if (button.dataset.t === "position") position = Math.max(2, Math.min(50, position + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
