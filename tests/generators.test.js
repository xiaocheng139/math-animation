import { test, assert, assertEqual } from "./run.js";
import * as timesTables from "../js/activities/multiplication/times-tables.js";
import * as areaModel from "../js/activities/multiplication/area-model.js";
import * as bigNumbers from "../js/activities/multiplication/big-numbers.js";
import * as fairSharing from "../js/activities/division/fair-sharing.js";
import * as remainders from "../js/activities/division/remainders.js";
import * as factFamilies from "../js/activities/division/fact-families.js";
import * as factorRectangles from "../js/activities/factors-multiples/factor-rectangles.js";
import * as multiplesHopscotch from "../js/activities/factors-multiples/multiples-hopscotch.js";
import * as whatIsAFraction from "../js/activities/fractions/what-is-a-fraction.js";
import * as equivalent from "../js/activities/fractions/equivalent.js";
import * as comparing from "../js/activities/fractions/comparing.js";
import * as placeValue from "../js/activities/decimals/place-value.js";
import * as numberLineZoom from "../js/activities/decimals/number-line-zoom.js";
import * as money from "../js/activities/decimals/money.js";
import * as shapes from "../js/activities/geometry/shapes.js";
import * as angles from "../js/activities/geometry/angles.js";
import * as perimeterArea from "../js/activities/geometry/perimeter-area.js";
import * as ruler from "../js/activities/measurement/ruler.js";
import * as units from "../js/activities/measurement/units.js";
import * as stepHopper from "../js/activities/number-sequences/step-hopper.js";
import * as positionJumps from "../js/activities/number-sequences/position-jumps.js";
import * as farTerms from "../js/activities/number-sequences/far-terms.js";
import * as backwardSearch from "../js/activities/number-sequences/backward-search.js";
import * as sequenceDetective from "../js/activities/number-sequences/sequence-detective.js";
import { positionOf, termAt } from "../js/activities/number-sequences/shared.js";

export function checkGenerator(name, generateQuestion, checkAnswer) {
  test(`${name}: 100 questions have valid shape and correct answers`, () => {
    let prev = null;
    for (let i = 0; i < 100; i++) {
      const q = generateQuestion(prev);
      assert(q.prompt.length > 0, "prompt required");
      assert(q.hint.length > 0, "hint required");
      if (q.type === "choice") {
        assert(q.choices.length >= 3, "at least 3 choices");
        assertEqual(q.choices.filter((c) => c.correct).length, 1, "exactly one correct");
        const labels = q.choices.map((c) => c.label);
        assertEqual(new Set(labels).size, labels.length, "choices must be unique");
      } else {
        assertEqual(q.type, "numeric");
        assert(Number.isFinite(q.answer), "numeric answer required");
      }
      checkAnswer(q);
      if (prev) assert(q.prompt !== prev.prompt, "no immediate repeats");
      prev = q;
    }
  });
}

function productFromPrompt(q) {
  const m = q.prompt.match(/(\d+)\s*×\s*(\d+)/);
  assert(m, `prompt should contain a × b: ${q.prompt}`);
  return Number(m[1]) * Number(m[2]);
}

checkGenerator("times-tables", timesTables.generateQuestion, (q) => {
  const product = productFromPrompt(q);
  const correct = Number(q.choices.find((c) => c.correct).label);
  assertEqual(correct, product);
  const m = q.prompt.match(/(\d+)\s*×\s*(\d+)/);
  assert(Number(m[1]) >= 2 && Number(m[1]) <= 9, "a in 2..9");
  assert(Number(m[2]) >= 2 && Number(m[2]) <= 9, "b in 2..9");
});

checkGenerator("area-model", areaModel.generateQuestion, (q) => {
  const m = q.prompt.match(/(\d+)\s*×\s*(\d+)/);
  const correct = Number(q.choices.find((c) => c.correct).label);
  assertEqual(correct, Number(m[1]) * Number(m[2]));
  assert(Number(m[1]) >= 12 && Number(m[1]) <= 18, "a in 12..18");
});

checkGenerator("big-numbers", bigNumbers.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/(\d+)\s*×\s*(\d+)/);
  assertEqual(q.answer, Number(m[1]) * Number(m[2]));
  assert(Number(m[1]) >= 11 && Number(m[1]) <= 19, "a in 11..19");
});

checkGenerator("fair-sharing", fairSharing.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/Share (\d+) cookies among (\d+) friends/);
  assert(m, `prompt shape: ${q.prompt}`);
  const total = Number(m[1]);
  const friends = Number(m[2]);
  assertEqual(total % friends, 0, "must divide evenly");
  assertEqual(q.answer, total / friends);
  assert(friends >= 2 && friends <= 9, "friends in 2..9");
  assert(q.answer >= 2 && q.answer <= 9, "quotient in 2..9");
});

checkGenerator("remainders", remainders.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/You have (\d+) eggs\. Each carton holds (\d+)/);
  assert(m, `prompt shape: ${q.prompt}`);
  const total = Number(m[1]);
  const size = Number(m[2]);
  assertEqual(q.answer, total % size, "answer is the remainder");
  assert(q.answer >= 1 && q.answer < size, "remainder in 1..size-1");
  assert(size >= 3 && size <= 9, "carton size in 3..9");
});

checkGenerator("fact-families", factFamilies.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/(\d+) × (\d+) = (\d+)\. So (\d+) ÷ (\d+) = \?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const [a, b, c, dividend, divisor] = m.slice(1).map(Number);
  assertEqual(c, a * b, "product correct");
  assertEqual(dividend, c, "divides the product");
  assert(divisor === a || divisor === b, "divisor from the family");
  assertEqual(q.answer, c / divisor);
});

checkGenerator("factor-rectangles", factorRectangles.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  const m = q.prompt.match(/factor of (\d+)\?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const n = Number(m[1]);
  for (const c of q.choices) {
    if (c.correct) assertEqual(n % Number(c.label), 0, `${c.label} should divide ${n}`);
    else assert(n % Number(c.label) !== 0, `${c.label} should NOT divide ${n}`);
  }
});

checkGenerator("multiples-hopscotch", multiplesHopscotch.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  const m = q.prompt.match(/multiple of (\d+)\?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const n = Number(m[1]);
  for (const c of q.choices) {
    if (c.correct) assertEqual(Number(c.label) % n, 0, `${c.label} should be a multiple of ${n}`);
    else assert(Number(c.label) % n !== 0, `${c.label} should NOT be a multiple of ${n}`);
  }
});

checkGenerator("what-is-a-fraction", whatIsAFraction.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  const m = q.prompt.match(/has (\d+) equal pieces\. (\d+) of them are shaded/);
  assert(m, `prompt shape: ${q.prompt}`);
  const pieces = Number(m[1]);
  const shaded = Number(m[2]);
  assert(pieces >= 2 && pieces <= 12, "pieces in 2..12");
  assert(shaded >= 1 && shaded < pieces, "shaded in 1..pieces-1");
  assertEqual(q.choices.find((c) => c.correct).label, `${shaded}/${pieces}`);
  assert(typeof q.renderVisual === "function", "has a visual");
});

checkGenerator("equivalent", equivalent.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/(\d+)\/(\d+) = \?\/(\d+)/);
  assert(m, `prompt shape: ${q.prompt}`);
  const [n, d, target] = m.slice(1).map(Number);
  assertEqual(target % d, 0, "target denominator is a multiple");
  assertEqual(q.answer, n * (target / d));
  assert(n >= 1 && n < d, "proper fraction");
  assert(d >= 2 && d <= 6, "denominator in 2..6");
});

checkGenerator("comparing", comparing.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  assert(/Which fraction is the biggest\?/.test(q.prompt), `prompt shape: ${q.prompt}`);
  const value = (label) => {
    const [num, den] = label.split("/").map(Number);
    return num / den;
  };
  const correct = q.choices.find((c) => c.correct);
  for (const c of q.choices) {
    if (!c.correct) assert(value(c.label) < value(correct.label),
      `${correct.label} must beat ${c.label}`);
  }
});

checkGenerator("place-value", placeValue.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/(\d+) hundreds \+ (\d+) tens \+ (\d+) ones/);
  assert(m, `prompt shape: ${q.prompt}`);
  const [h, t, o] = m.slice(1).map(Number);
  assertEqual(q.answer, 100 * h + 10 * t + o);
  assert(h >= 1 && h <= 9, "hundreds in 1..9");
  assert(t <= 9 && o <= 9, "tens/ones in 0..9");
});

checkGenerator("number-line-zoom", numberLineZoom.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  let m = q.prompt.match(/halfway between (\d+) and (\d+)\?/);
  if (m) {
    const a = Number(m[1]);
    assertEqual(Number(m[2]), a + 1, "adjacent whole numbers");
    assertEqual(q.answer, (10 * a + 5) / 10);
    return;
  }
  m = q.prompt.match(/one tenth more than (\d+)\.(\d)\?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const [a, t] = m.slice(1).map(Number);
  assertEqual(q.answer, (10 * a + t + 1) / 10);
});

checkGenerator("money", money.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/(\d+) × \$1, (\d+) × 10¢, (\d+) × 1¢/);
  assert(m, `prompt shape: ${q.prompt}`);
  const [d, t, p] = m.slice(1).map(Number);
  assertEqual(q.answer, (100 * d + 10 * t + p) / 100);
  assert(q.answer > 0, "never zero money");
  assert(d <= 5 && t <= 9 && p <= 9, "bounds");
});

checkGenerator("shapes", shapes.generateQuestion, (q) => {
  if (q.type === "numeric") {
    const m = q.prompt.match(/How many (?:sides|corners) does a (\w+) have\?/);
    assert(m, `prompt shape: ${q.prompt}`);
    const entry = shapes.SHAPES.find((s) => s.name === m[1]);
    assert(entry, `known shape: ${m[1]}`);
    assertEqual(q.answer, entry.sides);
  } else {
    const m = q.prompt.match(/Which shape has (\d+) sides\?/);
    assert(m, `prompt shape: ${q.prompt}`);
    const n = Number(m[1]);
    for (const c of q.choices) {
      const entry = shapes.SHAPES.find((s) => s.name === c.label);
      assert(entry, `known shape: ${c.label}`);
      if (c.correct) assertEqual(entry.sides, n);
      else assert(entry.sides !== n, `${c.label} must not have ${n} sides`);
    }
  }
});

checkGenerator("angles", angles.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  const m = q.prompt.match(/An angle measures (\d+)°\. What kind of angle is it\?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const deg = Number(m[1]);
  assert(deg >= 15 && deg <= 180 && deg % 15 === 0, "deg in 15..180 step 15");
  const kind = angles.classify(deg);
  for (const c of q.choices) {
    assertEqual(c.correct, c.label === kind, `choice ${c.label} vs ${kind}`);
  }
});

checkGenerator("perimeter-area", perimeterArea.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/A rectangle is (\d+) squares wide and (\d+) squares tall\. What is its (perimeter|area)\?/);
  assert(m, `prompt shape: ${q.prompt}`);
  const w = Number(m[1]);
  const h = Number(m[2]);
  assert(w >= 2 && w <= 9 && h >= 2 && h <= 9, "w,h in 2..9");
  assertEqual(q.answer, m[3] === "perimeter" ? 2 * (w + h) : w * h);
});

checkGenerator("ruler", ruler.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const m = q.prompt.match(/starts at ([\d.]+) cm and ends at ([\d.]+) cm/);
  assert(m, `prompt shape: ${q.prompt}`);
  const start = Number(m[1]);
  const end = Number(m[2]);
  assert(end <= 15, "fits the ruler");
  assertEqual(q.answer, (end * 2 - start * 2) / 2, "length = end - start");
  assert(q.answer >= 1 && q.answer <= 10, "length in 1..10");
  assertEqual(Number.isInteger(q.answer * 2), true, "half-cm steps");
});

checkGenerator("units", units.generateQuestion, (q) => {
  if (q.type === "numeric") {
    const m = q.prompt.match(/How many (\w+) are in (\d+) (\w+)\?/);
    assert(m, `prompt shape: ${q.prompt}`);
    const factor = { m: 100, kg: 1000, L: 1000 }[m[3]];
    assert(factor, `known big unit: ${m[3]}`);
    assertEqual(q.answer, Number(m[2]) * factor);
  } else {
    const m = q.prompt.match(/Which unit is best for measuring (.+)\?/);
    assert(m, `prompt shape: ${q.prompt}`);
    const item = units.ITEMS.find((i) => i.phrase === m[1]);
    assert(item, `known item: ${m[1]}`);
    for (const c of q.choices) {
      if (c.correct) assertEqual(c.label, item.unit);
      else assert(units.DIMENSIONS[c.label] !== units.DIMENSIONS[item.unit],
        `wrong choice ${c.label} must be a different dimension`);
    }
  }
});

checkGenerator("step-hopper", stepHopper.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  const m = q.prompt.match(/(\d+), (\d+), (\d+), (\d+),/);
  assert(m, `prompt shape: ${q.prompt}`);
  const values = m.slice(1).map(Number);
  const step = values[1] - values[0];
  assert(step >= 2 && step <= 9, "step in 2..9");
  assertEqual(values[2] - values[1], step, "constant second hop");
  assertEqual(values[3] - values[2], step, "constant third hop");
  assertEqual(q.choices.find((c) => c.correct).label, `+${step}`);
});

function sequencePrompt(q) {
  const m = q.prompt.match(/starts at (\d+) and adds (\d+) each time/);
  assert(m, `prompt shape: ${q.prompt}`);
  return { start: Number(m[1]), step: Number(m[2]) };
}

checkGenerator("position-jumps", positionJumps.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const { start, step } = sequencePrompt(q);
  const m = q.prompt.match(/What is the (\d+)th number\?/);
  assert(m, `prompt asks for position: ${q.prompt}`);
  assertEqual(q.answer, termAt(start, step, Number(m[1])));
});

checkGenerator("far-terms", farTerms.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const { start, step } = sequencePrompt(q);
  const m = q.prompt.match(/What is the (\d+)th number\?/);
  assert(m, `prompt asks for position: ${q.prompt}`);
  assert(Number(m[1]) >= 12 && Number(m[1]) <= 40, "far position in 12..40");
  assertEqual(q.answer, termAt(start, step, Number(m[1])));
});

checkGenerator("backward-search", backwardSearch.generateQuestion, (q) => {
  assertEqual(q.type, "numeric");
  const { start, step } = sequencePrompt(q);
  const m = q.prompt.match(/What position is (\d+)\?/);
  assert(m, `prompt asks for target: ${q.prompt}`);
  assertEqual(q.answer, positionOf(start, step, Number(m[1])));
  assert(q.answer >= 12 && q.answer <= 40, "position in 12..40");
});

checkGenerator("sequence-detective", sequenceDetective.generateQuestion, (q) => {
  assertEqual(q.type, "choice");
  const { start, step } = sequencePrompt(q);
  const m = q.prompt.match(/Is (\d+) in the sequence\?/);
  assert(m, `prompt asks about membership: ${q.prompt}`);
  const exact = positionOf(start, step, Number(m[1])) !== null;
  const correct = q.choices.find((c) => c.correct).label;
  assertEqual(correct, exact ? "Yes, it lands exactly" : "No, it lands between steps");
});
