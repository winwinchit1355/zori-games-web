/* Zori Games — per-game guest progress in LocalStorage
   (zori.games.progress.v1): best score, last score, play count and
   levels played, keyed by game id. No account needed.
   Games can report a finished run from their iframe with:
     window.parent.postMessage(
       { type: "zori:score", gameId: "mango-catcher", score: 120, level: 1 },
       window.location.origin);
   Same-origin messages only. Portal code can also call
   window.ZoriProgress.recordPlay / recordScore directly (player.js
   already does: launch counts a play, GAME_OVER records the score).
   A "zori:progress" CustomEvent fires on document after each update. */
import { readJson, writeJson } from "./storage.js";

const PROGRESS_KEY = "zori.games.progress.v1";
const GAME_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const MAX_LEVELS = 100;

const emptyEntry = () => ({ bestScore: 0, lastScore: null, plays: 0, levels: [], lastPlayedAt: null });

function cleanLevel(level) {
  if (typeof level !== "string" && typeof level !== "number") return null;
  const value = String(level).trim();
  return value && value.length <= 32 && !/[\u0000-\u001f\u007f]/.test(value) ? value : null;
}
function cleanEntry(raw) {
  const entry = emptyEntry();
  if (!raw || typeof raw !== "object") return entry;
  if (Number.isFinite(raw.bestScore) && raw.bestScore > 0) entry.bestScore = Math.floor(raw.bestScore);
  if (Number.isFinite(raw.lastScore) && raw.lastScore >= 0) entry.lastScore = Math.floor(raw.lastScore);
  if (Number.isFinite(raw.plays) && raw.plays > 0) entry.plays = Math.floor(raw.plays);
  if (Array.isArray(raw.levels)) {
    entry.levels = [...new Set(raw.levels.map(cleanLevel).filter(Boolean))].slice(0, MAX_LEVELS);
  }
  if (Number.isFinite(raw.lastPlayedAt) && raw.lastPlayedAt > 0) entry.lastPlayedAt = raw.lastPlayedAt;
  return entry;
}
function readAll() {
  const raw = readJson(PROGRESS_KEY, {});
  const out = {};
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const [id, entry] of Object.entries(raw)) {
      if (GAME_ID_RE.test(id)) out[id] = cleanEntry(entry);
    }
  }
  return out;
}
function saveEntry(gameId, entry) {
  const all = readAll();
  all[gameId] = entry;
  writeJson(PROGRESS_KEY, all);
  try {
    document.dispatchEvent(new CustomEvent("zori:progress", { detail: { gameId, entry: { ...entry } } }));
  } catch { /* non-DOM context */ }
  return { ...entry, levels: [...entry.levels] };
}
function addLevel(entry, level) {
  const clean = cleanLevel(level);
  if (clean && !entry.levels.includes(clean)) {
    entry.levels.push(clean);
    if (entry.levels.length > MAX_LEVELS) entry.levels = entry.levels.slice(-MAX_LEVELS);
  }
}

/* Progress for one game (defaults when never played). */
export function getProgress(gameId) {
  if (typeof gameId !== "string" || !GAME_ID_RE.test(gameId)) return emptyEntry();
  return readAll()[gameId] || emptyEntry();
}
export function getAllProgress() { return readAll(); }

/* Count one launch/play session. Returns the updated entry or null. */
export function recordPlay(gameId, level) {
  if (typeof gameId !== "string" || !GAME_ID_RE.test(gameId)) return null;
  const entry = getProgress(gameId);
  entry.plays += 1;
  entry.lastPlayedAt = Date.now();
  addLevel(entry, level);
  return saveEntry(gameId, entry);
}

/* Record a finished run's score. By default this does not add a play
   (the player already counted the launch); pass { countPlay: true }
   when the score report is the only signal of a completed play. */
export function recordScore(gameId, score, level, options) {
  if (typeof gameId !== "string" || !GAME_ID_RE.test(gameId)) return null;
  if (typeof score !== "number" || !Number.isFinite(score) || score < 0) return null;
  const value = Math.min(Math.floor(score), 1000000000);
  const entry = getProgress(gameId);
  entry.lastScore = value;
  if (value > entry.bestScore) entry.bestScore = value;
  if (options && options.countPlay) entry.plays += 1;
  entry.lastPlayedAt = Date.now();
  addLevel(entry, level);
  return saveEntry(gameId, entry);
}

export function clearProgress(gameId) {
  if (typeof gameId === "string" && GAME_ID_RE.test(gameId)) {
    const all = readAll();
    delete all[gameId];
    writeJson(PROGRESS_KEY, all);
  } else if (gameId === undefined) {
    writeJson(PROGRESS_KEY, {});
  }
}

/* Simple score bridge for embedded games (see header comment).
   Stricter per-iframe validation lives in player.js; here we still
   require a same-origin sender and a well-formed payload. */
window.addEventListener("message", (event) => {
  if (event.origin !== window.location.origin) return;
  const msg = event.data;
  if (!msg || typeof msg !== "object" || msg.type !== "zori:score") return;
  recordScore(msg.gameId, msg.score, msg.level, { countPlay: true });
});

window.ZoriProgress = { getProgress, getAllProgress, recordPlay, recordScore, clearProgress };
