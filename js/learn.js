import { store, starsFor } from "./store.js?v=20260710.2";
import { headerHTML, wireHeader, starRowHTML } from "./ui.js?v=20260710.2";
import { startPractice } from "./quiz.js?v=20260710.2";

export async function renderLearn(app, topic, act) {
  const mod = await act.load();
  const activityKey = `${topic.id}/${act.id}`;
  let stageCleanup = null;

  function shellHTML(mode) {
    const earned = starsFor(store.getActivity(activityKey));
    return `<div class="shell t-${topic.color}">${headerHTML()}
      <div class="learn-header">
        <div class="page-title" style="margin:0;">
          <a href="#/topic/${topic.id}"><button class="back-btn">← ${topic.name}</button></a>
          <h1>${act.emoji} ${act.name}</h1>
          ${starRowHTML(earned)}
        </div>
        <div class="mode-toggle">
          <button data-mode="play" class="${mode === "play" ? "active" : ""}">Play</button>
          <button data-mode="practice" class="${mode === "practice" ? "active" : ""}">Practice</button>
        </div>
      </div>
      <div class="stage" id="stage"></div>
    </div>`;
  }

  function switchMode(mode) {
    stageCleanup?.();
    stageCleanup = null;
    app.innerHTML = shellHTML(mode);
    wireHeader(app);
    app.querySelectorAll(".mode-toggle button").forEach((btn) =>
      btn.addEventListener("click", () => switchMode(btn.dataset.mode)));
    const stage = app.querySelector("#stage");
    if (mode === "play") {
      stageCleanup = mod.mountPlay(stage, { topic, activity: act });
    } else {
      stageCleanup = startPractice(stage, {
        activityKey,
        generateQuestion: mod.generateQuestion,
        onRoundEnd: () => switchMode("play"),
      });
    }
  }

  switchMode("play");
  return () => { stageCleanup?.(); };
}
