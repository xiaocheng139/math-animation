import { randInt, shuffle } from "../../quiz.js";
import { valuesFrom, sequenceCards } from "./shared.js";

function visual(start, step) {
  return (el) => {
    const values = valuesFrom(start, step, 5);
    el.innerHTML = `<div class="sequence-track" aria-hidden="true">${sequenceCards(values)}
      <div class="sequence-hop-label">Every hop is +${step}</div></div>`;
  };
}

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    const start = randInt(2, 20);
    const step = randInt(2, 9);
    const values = valuesFrom(start, step, 4);
    const prompt = `What number is added each time? ${values.join(", ")}, ...`;
    if (prev?.prompt === prompt) continue;
    const wrongs = new Set([step - 1, step + 1, step + 2, step + 3]);
    wrongs.delete(step);
    return {
      type: "choice",
      prompt,
      renderVisual: visual(start, step),
      choices: shuffle([
        { label: `+${step}`, correct: true },
        ...[...wrongs].slice(0, 3).map((value) => ({ label: `+${value}`, correct: false })),
      ]),
      hint: `Compare neighbours: ${values[1]} - ${values[0]} = ${step}. Every hop must be the same size.`,
    };
  }
  return {
    type: "choice",
    prompt: "What number is added each time? 10, 13, 16, 19, ...",
    renderVisual: visual(10, 3),
    choices: [
      { label: "+3", correct: true }, { label: "+2", correct: false },
      { label: "+4", correct: false }, { label: "+5", correct: false },
    ],
    hint: "Compare neighbours: 13 - 10 = 3. Every hop must be the same size.",
  };
}

export function mountPlay(container) {
  let start = 10;
  let step = 3;
  container.innerHTML = `
    <p class="quiz-prompt" id="shReadout"></p>
    <div class="sequence-controls">
      <label>Start <button data-t="start" data-d="-1" aria-label="Lower the start">-</button> <b id="shStart"></b> <button data-t="start" data-d="1" aria-label="Raise the start">+</button></label>
      <label>Hop size <button data-t="step" data-d="-1" aria-label="Make the hop smaller">-</button> <b id="shStep"></b> <button data-t="step" data-d="1" aria-label="Make the hop bigger">+</button></label>
    </div>
    <div class="sequence-track" id="shTrack"></div>
    <p class="sequence-note" id="shNote"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">Try this</span>Make the next number land exactly on 25. Which hop size works?</div>
      <div class="chip life"><span class="chip-label">Real life</span>A game that gives 3 points every round makes a number pattern of scores.</div>
    </div>`;

  const draw = () => {
    const values = valuesFrom(start, step, 6);
    container.querySelector("#shStart").textContent = start;
    container.querySelector("#shStep").textContent = `+${step}`;
    container.querySelector("#shReadout").textContent = `Start at ${start}. Hop forward by ${step} each time.`;
    container.querySelector("#shTrack").innerHTML = `${sequenceCards(values)}<div class="sequence-hop-label">+${step} every time</div>`;
    container.querySelector("#shNote").textContent = `${values[1]} - ${values[0]} = ${step}, and ${values[2]} - ${values[1]} = ${step}. The rule stays the same.`;
  };
  const onClick = (event) => {
    const button = event.target.closest("button[data-t]");
    if (!button) return;
    const delta = Number(button.dataset.d);
    if (button.dataset.t === "start") start = Math.max(1, Math.min(30, start + delta));
    else step = Math.max(1, Math.min(10, step + delta));
    draw();
  };
  container.addEventListener("click", onClick);
  draw();
  return () => container.removeEventListener("click", onClick);
}
