export function termAt(start, step, position) {
  return start + (position - 1) * step;
}

export function valuesFrom(start, step, count) {
  return Array.from({ length: count }, (_, index) => termAt(start, step, index + 1));
}

export function positionOf(start, step, value) {
  const distance = value - start;
  if (step <= 0 || distance < 0 || distance % step !== 0) return null;
  return distance / step + 1;
}

export function sequenceFacts(start, step, value) {
  const distance = value - start;
  const jumps = Math.floor(distance / step);
  const remainder = distance % step;
  return {
    distance,
    jumps,
    remainder,
    position: positionOf(start, step, value),
  };
}

export function sequenceCards(values, activePosition = null) {
  return values.map((value, index) => `
    <div class="sequence-card${activePosition === index + 1 ? " active" : ""}">
      <span>term ${index + 1}</span><b>${value}</b>
    </div>`).join("");
}
