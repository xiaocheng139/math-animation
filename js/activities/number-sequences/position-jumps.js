import { randInt } from "../../quiz.js";
import { termAt, valuesFrom, sequenceCards } from "./shared.js";

function visual(start, step, position) {
  return (el) => {
    const count = Math.max(5, position);
    el.innerHTML = `<div class="sequence-track" aria-hidden="true">${sequenceCards(valuesFrom(start, step, count), position)}
      <div class="sequence-hop-label">term ${position} needs ${position - 1} jumps</div></div>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const start = randInt(2, 20);
    const step = randInt(2, 7);
    const position = randInt(2, 10);
    const prompt = `The sequence starts at ${start} and adds ${step} each time. What is the ${position}th number?`;
    if (prev?.prompt === prompt) continue;
    return {
      type: "numeric",
      prompt,
      renderVisual: visual(start, step, position),
      answer: termAt(start, step, position),
      hint: `The ${position}th number needs ${position - 1} jumps. Start at ${start}, then add ${step} exactly ${position - 1} times.`,
    };
  }
  return {
    type: "numeric",
    prompt: "The sequence starts at 10 and adds 3 each time. What is the 4th number?",
    renderVisual: visual(10, 3, 4), answer: 19,
    hint: "The 4th number needs 3 jumps. Start at 10, then add 3 exactly 3 times.",
  };
}

export function mountPlay(container) {
  let start = 10;
  let step = 3;
  let position = 4;
  container.innerHTML = `
    <p class="quiz-prompt" id="pjReadout"></p>
    <div class="sequence-controls">
      <label>Start <button data-t="start" data-d="-1" aria-label="Lower the start">-</button> <b id="pjStart"></b> <button data-t="start" data-d="1" aria-label="Raise the start">+</button></label>
      <label>Hop <button data-t="step" data-d="-1" aria-label="Make the hop smaller">-</button> <b id="pjStep"></b> <button data-t="step" data-d="1" aria-label="Make the hop bigger">+</button></label>
    </div>
    <div class="sequence-position-buttons" id="pjPositions" aria-label="Choose a term position"></div>
    <div class="sequence-track" id="pjTrack"></div>
    <div class="sequence-explanation" id="pjExplain"></div>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">Try this</span>Choose term 1. Why are there zero jumps before it?</div>
      <div class="chip life"><span class="chip-label">Real life</span>The first shelf already has a label. You do not walk a shelf to reach it.</div>
    </div>`;
  const draw = () => {
    const value = termAt(start, step, position);
    container.querySelector("#pjStart").textContent = start;
    container.querySelector("#pjStep").textContent = `+${step}`;
    container.querySelector("#pjReadout").textContent = `Position ${position} is ${value}`;
    container.querySelector("#pjPositions").innerHTML = Array.from({ length: 8 }, (_, index) => {
      const p = index + 1;
      return `<button data-p="${p}" class="${p === position ? "active" : ""}">term ${p}</button>`;
    }).join("");
    container.querySelector("#pjTrack").innerHTML = sequenceCards(valuesFrom(start, step, 8), position);
    container.querySelector("#pjExplain").innerHTML = `<b>term ${position}</b> = ${start} + <b>${position - 1} jumps</b> x ${step} = <b>${value}</b>`;
  };
  const onClick = (event) => {
    const termButton = event.target.closest("button[data-p]");
    if (termButton) { position = Number(termButton.dataset.p); draw(); return; }
    const button = event.target.closest("button[data-t]");
    if (!button) return;
    if (button.dataset.t === "start") start = Math.max(1, Math.min(30, start + Number(button.dataset.d)));
    else step = Math.max(1, Math.min(10, step + Number(button.dataset.d)));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
