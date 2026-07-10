const RELEASE = "20260710.2";
const loadActivity = (path) => () => import(`${path}?v=${RELEASE}`);

export const registry = [
  {
    id: "multiplication", name: "Multiplication", emoji: "✖️", color: "purple",
    status: "ready", tagline: "Build rectangles, count groups, multiply anything!",
    activities: [
      { id: "area-model", name: "Area model", emoji: "🟪",
        blurb: "Build rectangles and watch numbers grow",
        load: loadActivity("./activities/multiplication/area-model.js") },
      { id: "times-tables", name: "Times tables playground", emoji: "🎯",
        blurb: "Groups, hops, and sticker packs",
        load: loadActivity("./activities/multiplication/times-tables.js") },
      { id: "big-numbers", name: "Big numbers by splitting", emoji: "🧩",
        blurb: "Split big ones into easy pieces",
        load: loadActivity("./activities/multiplication/big-numbers.js") },
    ],
  },
  {
    id: "division", name: "Division", emoji: "➗", color: "teal",
    status: "ready", tagline: "Share fairly, group things, find leftovers",
    activities: [
      { id: "fair-sharing", name: "Fair sharing", emoji: "🍪", blurb: "Everyone gets the same",
        load: loadActivity("./activities/division/fair-sharing.js") },
      { id: "remainders", name: "Grouping and remainders", emoji: "🥚", blurb: "Pack the cartons, spot the leftovers",
        load: loadActivity("./activities/division/remainders.js") },
      { id: "fact-families", name: "Fact families", emoji: "🔺", blurb: "× and ÷ are best friends",
        load: loadActivity("./activities/division/fact-families.js") },
    ],
  },
  {
    id: "factors-multiples", name: "Factors and multiples", emoji: "🧱", color: "pink",
    status: "ready", tagline: "Rectangles, patterns, and number hops",
    activities: [
      { id: "factor-rectangles", name: "Factor rectangles", emoji: "🧁", blurb: "Every way to arrange the tiles",
        load: loadActivity("./activities/factors-multiples/factor-rectangles.js") },
      { id: "multiples-hopscotch", name: "Multiples hopscotch", emoji: "🐇", blurb: "Hop the number chart in jumps",
        load: loadActivity("./activities/factors-multiples/multiples-hopscotch.js") },
    ],
  },
  {
    id: "fractions", name: "Fractions", emoji: "🍕", color: "coral",
    status: "ready", tagline: "Fair shares and pizza math",
    activities: [
      { id: "what-is-a-fraction", name: "What is a fraction?", emoji: "🍕", blurb: "Cut it up and name the pieces",
        load: loadActivity("./activities/fractions/what-is-a-fraction.js") },
      { id: "equivalent", name: "Equivalent fractions", emoji: "🥪", blurb: "Different cuts, same amount",
        load: loadActivity("./activities/fractions/equivalent.js") },
      { id: "comparing", name: "Comparing fractions", emoji: "⚖️", blurb: "Which is bigger?",
        load: loadActivity("./activities/fractions/comparing.js") },
    ],
  },
  {
    id: "decimals", name: "Decimals and place value", emoji: "🪙", color: "amber",
    status: "ready", tagline: "Blocks, number lines, and money",
    activities: [
      { id: "place-value", name: "Place-value builder", emoji: "🔢", blurb: "Hundreds, tens, and ones",
        load: loadActivity("./activities/decimals/place-value.js") },
      { id: "number-line-zoom", name: "Zoom the number line", emoji: "🔍", blurb: "Find the numbers between numbers",
        load: loadActivity("./activities/decimals/number-line-zoom.js") },
      { id: "money", name: "Money math", emoji: "💰", blurb: "Coins, bills, and decimal points",
        load: loadActivity("./activities/decimals/money.js") },
    ],
  },
  {
    id: "geometry", name: "Geometry", emoji: "📐", color: "blue",
    status: "ready", tagline: "Shapes, corners, and clever angles",
    activities: [
      { id: "shapes", name: "Shape safari", emoji: "🔷", blurb: "Spot the shape, count the sides",
        load: loadActivity("./activities/geometry/shapes.js") },
      { id: "angles", name: "Angle explorer", emoji: "📐", blurb: "Sharp, square, or wide?",
        load: loadActivity("./activities/geometry/angles.js") },
      { id: "perimeter-area", name: "Perimeter and area", emoji: "🏡", blurb: "Fence it or fill it",
        load: loadActivity("./activities/geometry/perimeter-area.js") },
    ],
  },
  {
    id: "measurement", name: "Measurement", emoji: "📏", color: "grass",
    status: "ready", tagline: "How long, how heavy, how much?",
    activities: [
      { id: "ruler", name: "Read the ruler", emoji: "📏", blurb: "How long is it really?",
        load: loadActivity("./activities/measurement/ruler.js") },
      { id: "units", name: "Unit match-up", emoji: "🐘", blurb: "Pick the right unit",
        load: loadActivity("./activities/measurement/units.js") },
    ],
  },
  {
    id: "number-sequences", name: "Number sequences", emoji: "🪜", color: "violet",
    status: "ready", tagline: "Start, hop, and solve far-away number patterns",
    activities: [
      { id: "step-hopper", name: "Find the hop", emoji: "🐾", blurb: "Spot the number added each time",
        load: loadActivity("./activities/number-sequences/step-hopper.js") },
      { id: "position-jumps", name: "Term or jump?", emoji: "1️⃣", blurb: "A position needs one fewer jumps",
        load: loadActivity("./activities/number-sequences/position-jumps.js") },
      { id: "far-terms", name: "Far-away terms", emoji: "🚀", blurb: "Find term 30 without 30 hops",
        load: loadActivity("./activities/number-sequences/far-terms.js") },
      { id: "backward-search", name: "Find the position", emoji: "🔎", blurb: "Work backwards from a number",
        load: loadActivity("./activities/number-sequences/backward-search.js") },
      { id: "sequence-detective", name: "Sequence detective", emoji: "🕵️", blurb: "Does this number land exactly?",
        load: loadActivity("./activities/number-sequences/sequence-detective.js") },
    ],
  },
  { id: "data-graphs", name: "Data and graphs", emoji: "📊", color: "gray", status: "soon", tagline: "", activities: [] },
  { id: "algebra-thinking", name: "Algebra thinking", emoji: "🤔", color: "gray", status: "soon", tagline: "", activities: [] },
];

export const getTopic = (id) => registry.find((t) => t.id === id);
export const getActivity = (topicId, activityId) =>
  getTopic(topicId)?.activities.find((a) => a.id === activityId);
