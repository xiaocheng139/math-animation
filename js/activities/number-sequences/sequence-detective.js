import { randInt, shuffle } from "../../quiz.js";
import { sequenceFacts, termAt } from "./shared.js";

function visual(start, step, target) {
  return (el) => {
    const { distance, jumps, remainder, position } = sequenceFacts(start, step, target);
    const exact = position !== null;
    el.innerHTML = `<div class="sequence-detective ${exact ? "exact" : "between"}" aria-hidden="true">
      <b>${target}</b>
      <span>${target} - ${start} = ${distance}</span>
      <span>${distance} / ${step} = ${jumps}${remainder ? ` remainder ${remainder}` : " exactly"}</span>
      <strong>${exact ? `It lands on term ${position}.` : "It lands between two terms."}</strong>
    </div>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const start = randInt(2, 30);
    const step = randInt(2, 9);
    const position = randInt(8, 30);
    const exact = Math.random() < 0.5;
    const target = termAt(start, step, position) + (exact ? 0 : randInt(1, step - 1));
    const prompt = `The sequence starts at ${start} and adds ${step} each time. Is ${target} in the sequence?`;
    if (prev?.prompt === prompt) continue;
    return {
      type: "choice", prompt, renderVisual: visual(start, step, target),
      choices: shuffle([
        { label: "Yes, it lands exactly", correct: exact },
        { label: "No, it lands between steps", correct: !exact },
        { label: "It must be the first number", correct: false },
      ]),
      hint: exact
        ? `${target} - ${start} divides exactly by ${step}, so it lands on a step.`
        : `${target} - ${start} leaves a remainder when divided by ${step}, so it lands between steps.`,
    };
  }
  return {
    type: "choice", prompt: "The sequence starts at 10 and adds 3 each time. Is 272 in the sequence?",
    renderVisual: visual(10, 3, 272),
    choices: [
      { label: "Yes, it lands exactly", correct: false },
      { label: "No, it lands between steps", correct: true },
      { label: "It must be the first number", correct: false },
    ],
    hint: "272 - 10 leaves a remainder when divided by 3, so it lands between steps.",
  };
}

export function mountPlay(container) {
  let start = 10;
  let step = 3;
  let target = 271;
  container.innerHTML = `
    <p class="quiz-prompt" id="sdReadout"></p>
    <div class="sequence-controls">
      <label>Start <button data-t="start" data-d="-1" aria-label="Lower the start">-</button> <b id="sdStart"></b> <button data-t="start" data-d="1" aria-label="Raise the start">+</button></label>
      <label>Hop <button data-t="step" data-d="-1" aria-label="Make the hop smaller">-</button> <b id="sdStep"></b> <button data-t="step" data-d="1" aria-label="Make the hop bigger">+</button></label>
      <label>Target <button data-t="target" data-d="-1" aria-label="Lower the target">-</button> <b id="sdTarget"></b> <button data-t="target" data-d="1" aria-label="Raise the target">+</button></label>
    </div>
    <div class="sequence-detective" id="sdDetective"></div>
    <p class="sequence-note" id="sdNote"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">Try this</span>Start at 271, then tap Target + once. Why does the answer change?</div>
      <div class="chip life"><span class="chip-label">Real life</span>A bus only stops at its marked stops. Some house numbers sit between two stops.</div>
    </div>`;
  const draw = () => {
    const { distance, remainder, position } = sequenceFacts(start, step, target);
    const exact = position !== null;
    container.querySelector("#sdStart").textContent = start;
    container.querySelector("#sdStep").textContent = `+${step}`;
    container.querySelector("#sdTarget").textContent = target;
    container.querySelector("#sdReadout").textContent = `Does ${target} belong to this pattern?`;
    visual(start, step, target)(container.querySelector("#sdDetective"));
    container.querySelector("#sdNote").textContent = exact
      ? `${distance} divides by ${step} with no remainder, so ${target} is term ${position}.`
      : `${distance} divided by ${step} leaves remainder ${remainder}, so ${target} is not a term.`;
  };
  const onClick = (event) => {
    const button = event.target.closest("button[data-t]");
    if (!button) return;
    const delta = Number(button.dataset.d);
    if (button.dataset.t === "start") start = Math.max(1, Math.min(target, start + delta));
    if (button.dataset.t === "step") step = Math.max(1, Math.min(10, step + delta));
    if (button.dataset.t === "target") target = Math.max(start, Math.min(500, target + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
