import { registry } from "./registry.js";
import { store, starsFor } from "./store.js";

export function mascotSVG(mood = "happy") {
  const mouths = {
    happy: `<path d="M40 74 Q60 92 80 74" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    oops: `<path d="M44 84 Q60 72 76 84" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    wow: `<ellipse cx="60" cy="80" rx="9" ry="12" fill="#fff"/>`,
  };
  return `<svg class="mascot" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sum the mascot">
    <circle cx="60" cy="62" r="50" fill="#7c5ce0"/>
    <circle cx="42" cy="48" r="11" fill="#fff"/><circle cx="78" cy="48" r="11" fill="#fff"/>
    <circle cx="44" cy="50" r="5" fill="#3b3355"/><circle cx="80" cy="50" r="5" fill="#3b3355"/>
    ${mouths[mood] ?? mouths.happy}
  </svg>`;
}

export function totalStars() {
  let total = 0;
  for (const topic of registry) {
    if (topic.status !== "ready") continue;
    for (const act of topic.activities) {
      total += starsFor(store.getActivity(`${topic.id}/${act.id}`));
    }
  }
  return total;
}

export function starRowHTML(earned, total = 3) {
  return `<span class="stars" aria-label="${earned} of ${total} stars">${"⭐".repeat(earned)}${"☆".repeat(total - earned)}</span>`;
}

export function headerHTML() {
  const muted = store.getSetting("muted");
  return `<header class="site-header">
    <a class="brand" href="#/">
      <span class="mascot-float">${mascotSVG("happy")}</span>
      <span><h1>Math Quest</h1><p>Ready to play with numbers?</p></span>
    </a>
    <div class="tools">
      <span class="star-pill">⭐ ${totalStars()}</span>
      <button class="ghost-btn" id="muteBtn" aria-label="${muted ? "Turn sound on" : "Turn sound off"}">${muted ? "🔇" : "🔊"}</button>
      <a class="ghost-btn" href="#/grown-ups">Grown-ups</a>
    </div>
  </header>`;
}

export function wireHeader(root) {
  root.querySelector("#muteBtn")?.addEventListener("click", (e) => {
    const muted = !store.getSetting("muted");
    store.setSetting("muted", muted);
    e.currentTarget.textContent = muted ? "🔇" : "🔊";
    e.currentTarget.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
  });
}
