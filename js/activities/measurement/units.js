import { randInt, shuffle } from "../../quiz.js";

export const DIMENSIONS = {
  cm: "length", m: "length", g: "mass", kg: "mass", mL: "volume", L: "volume",
};

export const ITEMS = [
  { phrase: "the length of a pencil", unit: "cm" },
  { phrase: "the length of an ant", unit: "cm" },
  { phrase: "the length of a bus", unit: "m" },
  { phrase: "the height of a door", unit: "m" },
  { phrase: "the mass of an apple", unit: "g" },
  { phrase: "the mass of a feather", unit: "g" },
  { phrase: "the mass of an elephant", unit: "kg" },
  { phrase: "the mass of your school bag", unit: "kg" },
  { phrase: "the medicine in a spoon", unit: "mL" },
  { phrase: "the juice in a juice box", unit: "mL" },
  { phrase: "the water in a bathtub", unit: "L" },
  { phrase: "the water in a fish tank", unit: "L" },
];

const CONVERSIONS = [
  ["cm", "m", 100],
  ["g", "kg", 1000],
  ["mL", "L", 1000],
];

export function generateQuestion(prev) {
  for (let tries = 0; tries < 30; tries++) {
    let q;
    if (Math.random() < 0.5) {
      const [small, big, factor] = CONVERSIONS[randInt(0, 2)];
      const n = randInt(2, 9);
      q = {
        type: "numeric",
        prompt: `How many ${small} are in ${n} ${big}?`,
        answer: n * factor,
        hint: `1 ${big} is ${factor} ${small}. So ${n} ${big} is ${n} × ${factor}.`,
      };
    } else {
      const item = ITEMS[randInt(0, ITEMS.length - 1)];
      const wrongs = shuffle(
        Object.keys(DIMENSIONS).filter((u) => DIMENSIONS[u] !== DIMENSIONS[item.unit])
      ).slice(0, 3);
      q = {
        type: "choice",
        prompt: `Which unit is best for measuring ${item.phrase}?`,
        choices: shuffle([
          { label: item.unit, correct: true },
          ...wrongs.map((u) => ({ label: u, correct: false })),
        ]),
        hint: `Is it a length, a mass, or a liquid? Pick the unit family first, then think big or small.`,
      };
    }
    if (prev && prev.prompt === q.prompt) continue;
    return q;
  }
  return {
    type: "numeric",
    prompt: "How many cm are in 3 m?",
    answer: 300,
    hint: "1 m is 100 cm. So 3 m is 3 × 100.",
  };
}

export function mountPlay(container) {
  let current = null;
  let score = 0;
  let played = 0;
  let timer = null;

  container.innerHTML = `
    <p class="quiz-prompt" id="unPrompt"></p>
    <div id="unButtons" style="display:flex; justify-content:center; gap:0.6rem; flex-wrap:wrap; margin-bottom:0.8rem;">
      ${["cm", "m", "g", "kg", "mL", "L"].map((u) => `<button data-unit="${u}" style="min-width:64px; font-size:1.1rem;">${u}</button>`).join("")}
    </div>
    <p id="unFeedback" style="text-align:center; min-height:1.6rem; font-weight:bold;"></p>
    <p id="unScore" style="text-align:center; color:var(--ink-soft);"></p>
    <div class="chip-row">
      <div class="chip try"><span class="chip-label">💡 Try this</span>
        What would you measure in litres at your house? Find three things!</div>
      <div class="chip life"><span class="chip-label">🌟 Real life</span>
        Nobody weighs an elephant in grams — you'd be writing zeros all day. Big things get big units!</div>
    </div>`;

  const next = () => {
    current = ITEMS[randInt(0, ITEMS.length - 1)];
    container.querySelector("#unPrompt").textContent =
      `Which unit fits ${current.phrase}?`;
    container.querySelector("#unFeedback").textContent = "";
  };

  const onClick = (e) => {
    const btn = e.target.closest("button[data-unit]");
    if (!btn || !current) return;
    played += 1;
    const fb = container.querySelector("#unFeedback");
    if (btn.dataset.unit === current.unit) {
      score += 1;
      fb.textContent = `Yes! ${current.unit} is just right. 🎉`;
      fb.style.color = "var(--topic-deep)";
    } else {
      fb.textContent = `Hmm — ${current.phrase} is best in ${current.unit}.`;
      fb.style.color = "var(--ink-soft)";
    }
    container.querySelector("#unScore").textContent = `Matched ${score} of ${played}`;
    const held = current;
    current = null;
    timer = setTimeout(() => { if (held) next(); }, 1100);
  };

  container.addEventListener("click", onClick);
  next();
  return () => {
    clearTimeout(timer);
    container.removeEventListener("click", onClick);
  };
}
