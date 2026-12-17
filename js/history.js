/* Zori Games — recently played (zori.games.recent.v1, max 20, deduped). */
import { readJson, writeJson } from "./storage.js";
const KEY = "zori.games.recent.v1";
const LIMIT = 20;
export function getRecent() {
  const v = readJson(KEY, []);
  if (!Array.isArray(v)) return [];
  const seen = new Set(); const out = [];
  for (const item of v) {
    const entry = typeof item === "string" ? { id: item, playedAt: 0 } : item;
    if (entry && typeof entry.id === "string" && !seen.has(entry.id)) {
      seen.add(entry.id);
      out.push({ id: entry.id, playedAt: Number(entry.playedAt) || 0 });
    }
  }
  return out.slice(0, LIMIT);
}
export function recordPlayed(id) {
  const next = [{ id, playedAt: Date.now() }, ...getRecent().filter((e) => e.id !== id)];
  writeJson(KEY, next.slice(0, LIMIT));
}
export function clearRecent() { writeJson(KEY, []); }
