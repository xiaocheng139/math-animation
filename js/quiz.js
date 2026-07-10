import { store, starsFor } from "./store.js?v=20260710.2";
import { confettiBurst, chime, mascotSVG } from "./ui.js?v=20260710.2";

export const ROUND_LENGTH = 10;

export function newRound() {
  return { index: 0, score: 0, streak: 0, attempted: false, done: false };
}

export function answer(state, isCorrect) {
  if (isCorrect) {
    const first = !state.attempted;
    const index = state.index + 1;
    return {
      state: {
        index,
        score: state.score + (first ? 1 : 0),
        streak: first ? state.streak + 1 : 0,
        attempted: false,
        done: index >= ROUND_LENGTH,
      },
      event: first ? "correct" : "correct-retry",
    };
  }
  if (!state.attempted) {
    return { state: { ...state, attempted: true, streak: 0 }, event: "hint" };
  }
  const index = state.index + 1;
  return {
    state: { index, score: state.score, streak: 0, attempted: false, done: index >= ROUND_LENGTH },
    event: "reveal",
  };
}

export function randInt(min, max) {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function shuffle(array) {
  const out = [...array];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

const CHEERS = ["Yes!", "You got it!", "Amazing!", "Super!", "Wow, nice one!"];

export function startPractice(container, { activityKey, generateQuestion, onRoundEnd }) {
  let state = newRound();
  let question = null;
  let recorded = false;
  let timer = null;
  let disposed = false;

  function dotsHTML() {
    return Array.from({ length: ROUND_LENGTH }, (_, i) => {
      if (i < state.index) return `<span class="hit"></span>`;
      return `<span></span>`;
    }).join("");
  }

  function feedback(kind, html) {
    const el = container.querySelector("#qfFeedback");
    el.className = `feedback ${kind}`;
    el.innerHTML = `${mascotSVG(kind === "good" ? "happy" : "oops")}<span>${html}</span>`;
  }

  function showQuestion() {
    question = generateQuestion(question);
    recorded = false;
    const answers =
      question.type === "choice"
        ? `<div class="quiz-choices">${question.choices
            .map((c, i) => `<button data-choice="${i}">${c.label}</button>`)
            .join("")}</div>`
        : `<div class="quiz-numeric">
             <input type="number" id="qfInput" inputmode="decimal" aria-label="Your answer" />
             <button class="check-btn" id="qfCheck">Check!</button>
           </div>`;
    container.innerHTML = `
      <div class="quiz-top">
        <span>Question ${state.index + 1} of ${ROUND_LENGTH}</span>
        <div class="quiz-dots">${dotsHTML()}</div>
      </div>
      <p class="quiz-prompt">${question.prompt}</p>
      <div class="quiz-visual" id="qfVisual"></div>
      ${answers}
      <div class="feedback" id="qfFeedback" aria-live="polite"></div>`;
    question.renderVisual?.(container.querySelector("#qfVisual"));
    container.querySelector("#qfInput")?.focus();
  }

  function correctLabel() {
    return question.type === "choice"
      ? question.choices.find((c) => c.correct).label
      : String(question.answer);
  }

  function later(fn, ms) {
    timer = setTimeout(() => { if (!disposed) fn(); }, ms);
  }

  function handleAnswer(isCorrect, pickedBtn) {
    if (!recorded) {
      store.recordAnswer(activityKey, isCorrect);
      recorded = true;
    }
    const result = answer(state, isCorrect);
    state = result.state;
    const ev = result.event;
    if (ev === "correct" || ev === "correct-retry") {
      pickedBtn?.classList.add("picked-right");
      container.querySelectorAll("button").forEach((b) => (b.disabled = true));
      const cheer = CHEERS[randInt(0, CHEERS.length - 1)];
      const streakNote = ev === "correct" && state.streak >= 3 ? ` That's ${state.streak} in a row! 🔥` : "";
      feedback("good", `${cheer}${streakNote}`);
      if (ev === "correct") { chime("correct"); confettiBurst(container); }
      later(next, 1000);
    } else if (ev === "hint") {
      pickedBtn?.classList.add("picked-wrong");
      if (pickedBtn) pickedBtn.disabled = true;
      chime("oops");
      feedback("think", `Almost! Hint: ${question.hint}`);
    } else {
      container.querySelectorAll("button").forEach((b) => (b.disabled = true));
      feedback("think", `The answer is <b>${correctLabel()}</b>. You'll get the next one!`);
      later(next, 1600);
    }
  }

  function next() {
    if (state.done) return roundEnd();
    showQuestion();
  }

  function roundEnd() {
    const before = starsFor(store.getActivity(activityKey));
    store.recordRound(activityKey, state.score);
    const after = starsFor(store.getActivity(activityKey));
    chime(after > before ? "star" : "round");
    const gained = after > before ? `<p>🎉 You earned a new star!</p>` : "";
    container.innerHTML = `<div class="round-end">
      <div class="big-stars">${"⭐".repeat(after)}${"☆".repeat(3 - after)}</div>
      <h2>You scored ${state.score} of ${ROUND_LENGTH}!</h2>
      ${gained}
      <div class="actions">
        <button id="qfAgain" class="check-btn">Play again</button>
        <button id="qfDone">All done</button>
      </div>
    </div>`;
    confettiBurst(container);
    container.querySelector("#qfAgain").addEventListener("click", () => {
      state = newRound();
      showQuestion();
    });
    container.querySelector("#qfDone").addEventListener("click", () => onRoundEnd?.());
  }

  const onClick = (e) => {
    const choiceBtn = e.target.closest("button[data-choice]");
    if (choiceBtn) {
      handleAnswer(question.choices[Number(choiceBtn.dataset.choice)].correct, choiceBtn);
      return;
    }
    if (e.target.closest("#qfCheck")) {
      const input = container.querySelector("#qfInput");
      if (input.value.trim() === "") return;
      handleAnswer(Number(input.value) === question.answer, null);
      input.value = "";
    }
  };
  const onKey = (e) => {
    if (e.key === "Enter" && container.querySelector("#qfInput") === document.activeElement) {
      container.querySelector("#qfCheck")?.click();
    }
  };
  container.addEventListener("click", onClick);
  container.addEventListener("keydown", onKey);
  showQuestion();

  return () => {
    disposed = true;
    clearTimeout(timer);
    container.removeEventListener("click", onClick);
    container.removeEventListener("keydown", onKey);
  };
}
