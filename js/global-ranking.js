// Public project URL only. Keep the server credentials in Supabase.
const globalRankingProjectUrl = "https://adwcphvqyvemyiluixcg.supabase.co";
const globalRankingOutboxPrefix = "iron-fury.global-score.v1.";
const globalRankingOutbox = new Map();
let globalRankingSending;
let globalRankingView = 0;
const globalScoreListeners = new Map();

function notifyGlobalScore(runId, status, rank) {
  globalScoreListeners.get(runId)?.(status, rank);
}

function sameGlobalScore(row, entry) {
  return row?.nickname === entry.nickname && row.score === entry.score &&
    new Date(row.ended_at).getTime() === new Date(entry.ended_at).getTime();
}

// Older server versions return no position. Then the client can still find
// the result in TOP 100; a lower position needs the updated server function.
async function resolveGlobalRank(entry) {
  try {
    const response = await requestGlobalRanking("GET");
    if (!response.ok) throw new Error("Ranking load failed");
    const rows = await response.json();
    const index = Array.isArray(rows) ? rows.findIndex(row => sameGlobalScore(row, entry)) : -1;
    notifyGlobalScore(entry.run_id, index >= 0 ? "ranked" : "unknown", index + 1);
  } catch {
    notifyGlobalScore(entry.run_id, "unknown");
  }
}

async function acceptedGlobalScore(entry, response) {
  if (!globalScoreListeners.has(entry.run_id)) return;
  let rank;
  try {
    rank = (await response.json())?.rank;
  } catch {
    // Position stays unknown; the result is already stored.
  }
  if (Number.isSafeInteger(rank) && rank > 0) {
    notifyGlobalScore(entry.run_id, "ranked", rank);
    return;
  }
  notifyGlobalScore(entry.run_id, "sent");
  await resolveGlobalRank(entry);
}

async function requestGlobalRanking(method, entry) {
  if (!globalRankingProjectUrl) throw new Error("Ranking endpoint unavailable");
  const response = await fetch(globalRankingProjectUrl + "/functions/v1/global-ranking", {
    method,
    headers: entry ? {"Content-Type": "application/json"} : undefined,
    body: entry ? JSON.stringify(entry) : undefined,
    credentials: "omit",
    signal: AbortSignal.timeout(6000)
  });
  return response;
}

function pendingGlobalScores() {
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key?.startsWith(globalRankingOutboxPrefix)) continue;
      let entry;
      try {
        entry = JSON.parse(localStorage.getItem(key));
      } catch {
        continue;
      }
      if (entry?.run_id && key === globalRankingOutboxPrefix + entry.run_id) {
        globalRankingOutbox.set(entry.run_id, entry);
      }
    }
  } catch {
    // Keep the in-memory queue if storage is disabled.
  }
  return globalRankingOutbox.values().next().value;
}

function queueGlobalScore(entry, onStatus) {
  if (!globalRankingProjectUrl) return null;
  try {
    const result = {
      run_id: crypto.randomUUID(),
      nickname: entry.name,
      character_class: entry.classId??"barbarian",
      ...(entry.subclassId?{character_subclass:entry.subclassId}:{}),
      round: entry.round,
      level: entry.level,
      wins: entry.wins,
      uncommon: entry.uncommon,
      score: entry.score,
      game_version: $("gameVersion").dataset.version,
      ended_at: new Date().toISOString()
    };
    globalRankingOutbox.set(result.run_id, result);
    if (onStatus) globalScoreListeners.set(result.run_id, onStatus);
    try {
      localStorage.setItem(globalRankingOutboxPrefix + result.run_id, JSON.stringify(result));
    } catch {
      // Sending can still succeed in this session.
    }
    void flushGlobalScores();
    return result.run_id;
  } catch {
    return null;
  }
}

function flushGlobalScores() {
  if (!globalRankingSending) {
    globalRankingSending = sendPendingGlobalScores().finally(() => {globalRankingSending = null});
  }
  return globalRankingSending;
}

function markQueuedGlobalScores() {
  for (const runId of globalRankingOutbox.keys()) notifyGlobalScore(runId, "queued");
}

async function sendPendingGlobalScores() {
  try {
    let entry;
    while ((entry = pendingGlobalScores())) {
      const response = await requestGlobalRanking("POST", entry);
      if (!response.ok && response.status !== 400) {
        markQueuedGlobalScores();
        break;
      }
      if (response.ok) void acceptedGlobalScore(entry, response);
      else notifyGlobalScore(entry.run_id, "rejected");
      try {
        localStorage.removeItem(globalRankingOutboxPrefix + entry.run_id);
      } catch {
        // The endpoint deduplicates retries after a response or storage failure.
        globalRankingOutbox.delete(entry.run_id);
        break;
      }
      globalRankingOutbox.delete(entry.run_id);
    }
  } catch {
    // Retry on the next connection, game launch or ranking visit.
    markQueuedGlobalScores();
  }
}

async function loadGlobalRanking(view) {
  const status = $("globalRankingStatus");
  const body = $("globalRankingRows");
  body.replaceChildren();
  $("globalRankingTable").hidden = true;
  status.textContent = "Wczytywanie rankingu globalnego…";
  try {
    void flushGlobalScores();
    const response = await requestGlobalRanking("GET");
    if (!response.ok) throw new Error("Ranking load failed");
    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("Invalid ranking response");
    if (view !== globalRankingView) return;
    for (const [index, row] of rows.slice(0, 100).entries()) {
      const tr = document.createElement("tr");
      const endedAt = new Date(row.ended_at);
      const date = Number.isNaN(endedAt.getTime()) ? "" : endedAt.toLocaleString("pl-PL");
      for (const value of [index + 1, row.nickname, rankingProfileName(row.character_class,row.character_subclass), row.level, row.round, row.wins, row.score, date, row.game_version]) {
        const td = document.createElement("td");
        td.textContent = String(value);
        tr.appendChild(td);
      }
      body.appendChild(tr);
    }
    $("globalRankingTable").hidden = !rows.length;
    status.textContent = rows.length ? "" : "Brak wyników w rankingu globalnym.";
  } catch {
    if (view === globalRankingView) status.textContent = "Ranking globalny jest niedostępny.";
  }
}

window.addEventListener?.("online", flushGlobalScores);
void flushGlobalScores();
