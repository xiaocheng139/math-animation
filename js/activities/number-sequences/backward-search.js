import { randInt } from "../../quiz.js";
import { termAt, sequenceFacts } from "./shared.js";

function visual(start, step, target) {
  return (el) => {
    const { distance, jumps, position } = sequenceFacts(start, step, target);
    el.innerHTML = `<div class="sequence-steps" aria-hidden="true">
      <div><span>1</span>${target} - ${start} = <b>${distance}</b></div>
      <div><span>2</span>${distance} / ${step} = <b>${jumps} jumps</b></div>
      <div><span>3</span>${jumps} jumps means <b>term ${position}</b></div>
    </div>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const start = randInt(2, 30);
    const step = randInt(2, 9);
    const position = randInt(12, 40);
    const target = termAt(start, step, position);
    const prompt = `The sequence starts at ${start} and adds ${step} each time. What position is ${target}?`;
    if (prev?.prompt === prompt) continue;
    return {
      type: "numeric", prompt, renderVisual: visual(start, step, target), answer: position,
      hint: `First find the distance from ${start}: ${target} - ${start}. Divide that distance by ${step} for the jumps, then add 1 for the position.`,
    };
  }
  return {
    type: "numeric", prompt: "The sequence starts at 10 and adds 3 each time. What position is 271?",
    renderVisual: visual(10, 3, 271), answer: 88,
    hint: "First find the distance from 10: 271 - 10. Divide that distance by 3 for the jumps, then add 1 for the position.",
  };
}

export function mountPlay(container) {
  let start = 10;
  let step = 3;
  let jumps = 87;
  container.innerHTML = `
    <p class="quiz-prompt" id="bsReadout"></p>
    <div class="sequence-controls">
      <label>Start <button data-t="start" data-d="-1" aria-label="Lower the start">-</button> <b id="bsStart"></b> <button data-t="start" data-d="1" aria-label="Raise the start">+</button></label>
      <label>Hop <button data-t="step" data-d="-1" aria-label="Make the hop smaller">-</button> <b id="bsStep"></b> <button data-t="step" data-d="1" aria-label="Make the hop bigger">+</button></label>
      <label>Jumps <button data-t="jumps" data-d="-1" aria-label="Use one fewer jump">-</button> <b id="bsJumps"></b> <button data-t="jumps" data-d="1" aria-label="Use one more jump">+</button></label>
    </div>
    <div class="sequence-steps" id="bsSteps"></div>
    <p class="sequence-note" id="bsNote"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">Try this</span>With 87 jumps, why is the answer term 88 instead of term 87?</div>
      <div class="chip life"><span class="chip-label">Real life</span>When you know a score, work backwards to find which level reached it.</div>
    </div>`;
  const draw = () => {
    const target = start + jumps * step;
    container.querySelector("#bsStart").textContent = start;
    container.querySelector("#bsStep").textContent = `+${step}`;
    container.querySelector("#bsJumps").textContent = jumps;
    container.querySelector("#bsReadout").textContent = `${target} is which term?`;
    visual(start, step, target)(container.querySelector("#bsSteps"));
    container.querySelector("#bsNote").textContent = `There are ${jumps} jumps after the first term, so ${target} is term ${jumps + 1}.`;
  };
  const onClick = (event) => {
    const button = event.target.closest("button[data-t]");
    if (!button) return;
    const delta = Number(button.dataset.d);
    if (button.dataset.t === "start") start = Math.max(1, Math.min(30, start + delta));
    if (button.dataset.t === "step") step = Math.max(1, Math.min(10, step + delta));
    if (button.dataset.t === "jumps") jumps = Math.max(0, Math.min(99, jumps + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
