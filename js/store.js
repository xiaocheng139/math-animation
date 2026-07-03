const KEY = "mathquest.progress.v1";
const CORRUPT_KEY = "mathquest.progress.corrupt";
const DAILY_KEEP_DAYS = 60;

const emptyActivity = () => ({
  rounds: 0, bestScore: 0, firstTryCorrect: 0, firstTryAttempts: 0, lastPlayed: null,
});

const emptyProgress = () => ({
  version: 1, activities: {}, daily: {}, settings: { muted: false },
});

const isoToday = () => new Date().toISOString().slice(0, 10);

function pruneDaily(progress, todayStr) {
  const cutoff = new Date(todayStr + "T00:00:00Z");
  cutoff.setUTCDate(cutoff.getUTCDate() - DAILY_KEEP_DAYS);
  const cut = cutoff.toISOString().slice(0, 10);
  for (const key of Object.keys(progress.daily)) {
    if (key < cut) delete progress.daily[key];
  }
}

function validShape(data) {
  return (
    data !== null &&
    typeof data === "object" &&
    data.version === 1 &&
    typeof data.activities === "object" && data.activities !== null &&
    typeof data.daily === "object" && data.daily !== null
  );
}

function normalize(data) {
  return {
    ...emptyProgress(),
    ...data,
    settings: { ...emptyProgress().settings, ...(data.settings ?? {}) },
  };
}

export function createStore(storage, today = isoToday) {
  let cache = null;

  function load() {
    if (cache) return cache;
    let raw = null;
    try { raw = storage.getItem(KEY); } catch { /* storage unavailable */ }
    if (raw == null) {
      cache = emptyProgress();
      return cache;
    }
    try {
      const data = JSON.parse(raw);
      if (!validShape(data)) throw new Error("bad shape");
      cache = normalize(data);
    } catch {
      try { storage.setItem(CORRUPT_KEY, raw); } catch { /* best effort */ }
      cache = emptyProgress();
    }
    return cache;
  }

  function save() {
    try { storage.setItem(KEY, JSON.stringify(cache)); } catch { /* stay in memory */ }
  }

  function activity(progress, id) {
    return progress.activities[id] ?? (progress.activities[id] = emptyActivity());
  }

  return {
    getProgress: () => load(),
    getActivity(id) {
      return { ...emptyActivity(), ...(load().activities[id] ?? {}) };
    },
    recordAnswer(id, firstTryCorrect) {
      const p = load();
      const a = activity(p, id);
      a.firstTryAttempts += 1;
      if (firstTryCorrect) a.firstTryCorrect += 1;
      a.lastPlayed = today();
      p.daily[today()] = (p.daily[today()] ?? 0) + 1;
      pruneDaily(p, today());
      save();
    },
    recordRound(id, score) {
      const p = load();
      const a = activity(p, id);
      a.rounds += 1;
      a.bestScore = Math.max(a.bestScore, score);
      a.lastPlayed = today();
      save();
    },
    getSetting: (key) => load().settings[key],
    setSetting(key, value) {
      load().settings[key] = value;
      save();
    },
    exportJSON: () => JSON.stringify(load(), null, 2),
    importJSON(text) {
      const data = JSON.parse(text);
      if (!validShape(data)) throw new Error("Not a Math Quest backup file");
      cache = normalize(data);
      save();
    },
    reset() {
      cache = emptyProgress();
      save();
    },
  };
}

export function starsFor(a) {
  let stars = 0;
  if (a.rounds >= 1) stars += 1;
  if (a.bestScore >= 8) stars += 1;
  if (a.bestScore >= 10) stars += 1;
  return stars;
}

export function accuracyFor(a) {
  return a.firstTryAttempts === 0 ? null : a.firstTryCorrect / a.firstTryAttempts;
}

export function needsHelp(a) {
  const acc = accuracyFor(a);
  return a.firstTryAttempts >= 20 && acc !== null && acc < 0.65;
}

export const store = createStore(window.localStorage);
