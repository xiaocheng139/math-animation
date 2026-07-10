import { registry, getTopic, getActivity } from "./registry.js?v=20260710.2";
import { store, starsFor } from "./store.js?v=20260710.2";
import { headerHTML, wireHeader, starRowHTML } from "./ui.js?v=20260710.2";

export function parseRoute(hash) {
  const parts = (hash || "").replace(/^#\/?/, "").split("/").filter(Boolean);
  if (parts.length === 0) return { page: "home" };
  if (parts[0] === "topic" && parts[1]) return { page: "topic", topicId: parts[1] };
  if (parts[0] === "learn" && parts[1] && parts[2]) {
    return { page: "learn", topicId: parts[1], activityId: parts[2] };
  }
  if (parts[0] === "grown-ups") return { page: "dashboard" };
  return { page: "home" };
}

let activeCleanup = null;

function setCleanup(fn) {
  activeCleanup = typeof fn === "function" ? fn : null;
}

function topicStars(topic) {
  return topic.activities.reduce(
    (sum, act) => sum + starsFor(store.getActivity(`${topic.id}/${act.id}`)), 0);
}

function renderHome(app) {
  const cards = registry.map((topic) => {
    if (topic.status !== "ready") {
      return `<div class="topic-card soon t-${topic.color}">
        <span class="emoji">${topic.emoji}</span>
        <h2>${topic.name}</h2>
        <span class="soon-badge">Coming soon</span>
      </div>`;
    }
    const earned = topicStars(topic);
    const max = topic.activities.length * 3;
    const pct = max === 0 ? 0 : Math.round((100 * earned) / max);
    return `<a class="topic-card t-${topic.color}" href="#/topic/${topic.id}">
      <span class="emoji">${topic.emoji}</span>
      <h2>${topic.name}</h2>
      <p class="blurb">${topic.tagline}</p>
      <div class="bar"><div style="width:${pct}%"></div></div>
      <p class="stars-line">⭐ ${earned} of ${max} stars</p>
    </a>`;
  }).join("");
  app.innerHTML = `<div class="shell">${headerHTML()}<div class="topic-grid">${cards}</div></div>`;
  wireHeader(app);
}

function renderTopic(app, topic) {
  const cards = topic.activities.map((act) => {
    const earned = starsFor(store.getActivity(`${topic.id}/${act.id}`));
    return `<div class="activity-card">
      <div><span class="emoji">${act.emoji}</span> ${starRowHTML(earned)}</div>
      <h2>${act.name}</h2>
      <p class="blurb">${act.blurb}</p>
      <a class="go-btn" href="#/learn/${topic.id}/${act.id}">Play!</a>
    </div>`;
  }).join("");
  app.innerHTML = `<div class="shell t-${topic.color}">${headerHTML()}
    <div class="page-title">
      <a class="back-btn" href="#/"><button class="back-btn">← Home</button></a>
      <h1>${topic.emoji} ${topic.name}</h1>
    </div>
    <div class="activity-grid">${cards}</div>
  </div>`;
  wireHeader(app);
}

async function render() {
  const app = document.querySelector("#app");
  if (activeCleanup) { activeCleanup(); activeCleanup = null; }
  const route = parseRoute(location.hash);
  if (route.page === "topic") {
    const topic = getTopic(route.topicId);
    if (topic && topic.status === "ready") return renderTopic(app, topic);
  }
  if (route.page === "learn") {
    const topic = getTopic(route.topicId);
    const act = getActivity(route.topicId, route.activityId);
    if (topic && act && act.load) {
      const { renderLearn } = await import("./learn.js?v=20260710.2");
      return setCleanup(await renderLearn(app, topic, act));
    }
  }
  if (route.page === "dashboard") {
    const { renderDashboard } = await import("./dashboard.js?v=20260710.2");
    return renderDashboard(app);
  }
  renderHome(app);
}

const appRoot = document.querySelector("#app");
if (appRoot) {
  window.addEventListener("hashchange", render);
  render();
}
