import { registry } from "./registry.js?v=20260710.2";
import { store, starsFor, accuracyFor, needsHelp } from "./store.js?v=20260710.2";
import { headerHTML, wireHeader } from "./ui.js?v=20260710.2";

function lastNDates(n) {
  const out = [];
  const d = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const day = new Date(d);
    day.setDate(d.getDate() - i);
    out.push(day.toISOString().slice(0, 10));
  }
  return out;
}

function relativeDay(iso) {
  if (!iso) return "never";
  const today = new Date().toISOString().slice(0, 10);
  if (iso === today) return "today";
  const diff = Math.round((new Date(today) - new Date(iso)) / 86400000);
  if (diff === 1) return "yesterday";
  return `${diff} days ago`;
}

const pct = (x) => (x === null ? "—" : `${Math.round(100 * x)}%`);

export function renderDashboard(app) {
  const progress = store.getProgress();
  const ready = registry.filter((t) => t.status === "ready");

  let starsEarned = 0, starsMax = 0, attempts = 0, correct = 0;
  const topicRows = ready.map((topic) => {
    let tStars = 0, tAttempts = 0, tCorrect = 0, tLast = null;
    const flags = [];
    const detailRows = topic.activities.map((act) => {
      const s = store.getActivity(`${topic.id}/${act.id}`);
      tStars += starsFor(s);
      tAttempts += s.firstTryAttempts;
      tCorrect += s.firstTryCorrect;
      if (s.lastPlayed && (!tLast || s.lastPlayed > tLast)) tLast = s.lastPlayed;
      if (needsHelp(s)) flags.push(act.name);
      return `<p>${act.emoji} ${act.name} — ${"⭐".repeat(starsFor(s)) || "no stars yet"},
        accuracy ${pct(accuracyFor(s))}, ${s.rounds} rounds, last played ${relativeDay(s.lastPlayed)}</p>`;
    }).join("");
    starsEarned += tStars;
    starsMax += topic.activities.length * 3;
    attempts += tAttempts;
    correct += tCorrect;
    const flagHTML = flags.length
      ? `<span class="help-flag">Needs help: ${flags.join(", ")}</span>` : "";
    return `<details>
      <summary>
        <span>${topic.emoji}</span> <b>${topic.name}</b> ${flagHTML}
        <span class="row-stats">
          <span>⭐ ${tStars}/${topic.activities.length * 3}</span>
          <span>${pct(tAttempts ? tCorrect / tAttempts : null)} accuracy</span>
          <span>${relativeDay(tLast)}</span>
        </span>
      </summary>
      <div class="detail">${detailRows}</div>
    </details>`;
  }).join("");

  const days = lastNDates(14);
  const daysPracticed = days.filter((d) => (progress.daily[d] ?? 0) > 0).length;
  const maxDay = Math.max(1, ...days.map((d) => progress.daily[d] ?? 0));
  const bars = days.map((d, i) =>
    `<div title="${d}: ${progress.daily[d] ?? 0} questions"
       class="${i === days.length - 1 ? "today" : ""}"
       style="height:${Math.round((100 * (progress.daily[d] ?? 0)) / maxDay)}%"></div>`).join("");

  app.innerHTML = `<div class="shell">${headerHTML()}
    <div class="page-title">
      <a href="#/"><button class="back-btn">← Back to Math Quest</button></a>
      <h1>Grown-ups corner</h1>
    </div>
    <div class="dash-metrics">
      <div class="metric"><div class="label">Stars earned</div><div class="value">${starsEarned} <small>of ${starsMax}</small></div></div>
      <div class="metric"><div class="label">Questions answered</div><div class="value">${attempts}</div></div>
      <div class="metric"><div class="label">First-try accuracy</div><div class="value">${pct(attempts ? correct / attempts : null)}</div></div>
      <div class="metric"><div class="label">Days practiced</div><div class="value">${daysPracticed} <small>of last 14</small></div></div>
    </div>
    <div class="dash-chart">
      <div class="label" style="color:var(--ink-soft); font-size:0.85rem; margin-bottom:0.5rem;">Questions per day, last 14 days</div>
      <div class="bars">${bars}</div>
    </div>
    <div class="dash-topics">${topicRows}</div>
    <div class="dash-actions">
      <button id="dashExport">⬇️ Export backup</button>
      <button id="dashImport">⬆️ Import backup</button>
      <input type="file" id="dashFile" accept="application/json,.json" hidden />
      <button id="dashReset" class="danger-btn">🗑️ Reset progress</button>
      <span id="dashMsg" style="align-self:center; color:var(--ink-soft); font-size:0.9rem;"></span>
    </div>
  </div>`;
  wireHeader(app);

  const msg = (text) => { app.querySelector("#dashMsg").textContent = text; };

  app.querySelector("#dashExport").addEventListener("click", () => {
    const blob = new Blob([store.exportJSON()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `math-quest-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  app.querySelector("#dashImport").addEventListener("click", () =>
    app.querySelector("#dashFile").click());
  app.querySelector("#dashFile").addEventListener("change", async (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // allow re-selecting the same file after a failed import
    if (!file) return;
    try {
      store.importJSON(await file.text());
      renderDashboard(app);
    } catch {
      msg("That file doesn't look like a Math Quest backup. Nothing was changed.");
    }
  });

  app.querySelector("#dashReset").addEventListener("click", () => {
    if (confirm("Delete ALL progress? This cannot be undone.")) {
      store.reset();
      renderDashboard(app);
    }
  });
}
