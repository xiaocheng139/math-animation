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
