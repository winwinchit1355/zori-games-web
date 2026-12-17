/* Zori Games — LocalStorage wrapper with in-memory fallback + key migration. */
const memory = {};
let available = false;
try {
  window.localStorage.setItem("zori.games.__probe__", "1");
  window.localStorage.removeItem("zori.games.__probe__");
  available = true;
} catch { available = false; }

function rawGet(key) {
  try { return available ? window.localStorage.getItem(key) : (memory[key] ?? null); }
  catch { return memory[key] ?? null; }
}
function rawSet(key, value) {
  try { if (available) window.localStorage.setItem(key, value); else memory[key] = value; }
  catch { memory[key] = value; }
}
function rawRemove(key) {
  try { if (available) window.localStorage.removeItem(key); } catch { /* ignore */ }
  delete memory[key];
}
export function readJson(key, fallback) {
  try { const raw = rawGet(key); return raw == null ? fallback : JSON.parse(raw); }
  catch { return fallback; }
}
export function writeJson(key, value) { rawSet(key, JSON.stringify(value)); }

/* Migrate v0.1 keys (zori.games.favorites / .recentlyPlayed / .preferences). */
(function migrate() {
  if (rawGet("zori.games.favorites.v1") == null) {
    const old = readJson("zori.games.favorites", null);
    if (Array.isArray(old)) writeJson("zori.games.favorites.v1", old.filter((x) => typeof x === "string"));
  }
  if (rawGet("zori.games.recent.v1") == null) {
    const old = readJson("zori.games.recentlyPlayed", null);
    if (Array.isArray(old)) {
      writeJson("zori.games.recent.v1",
        old.filter((x) => typeof x === "string").slice(0, 20).map((id) => ({ id, playedAt: Date.now() })));
    }
  }
  if (rawGet("zori.games.preferences.v1") == null) {
    const old = readJson("zori.games.preferences", null);
    if (old && typeof old === "object") writeJson("zori.games.preferences.v1", old);
  }
  ["zori.games.favorites", "zori.games.recentlyPlayed", "zori.games.preferences"].forEach(rawRemove);
})();

export const isPersistent = () => available;
export function getPreference(key, fallback) {
  const prefs = readJson("zori.games.preferences.v1", {});
  return prefs && Object.prototype.hasOwnProperty.call(prefs, key) ? prefs[key] : fallback;
}
export function setPreference(key, value) {
  const prefs = readJson("zori.games.preferences.v1", {});
  const next = prefs && typeof prefs === "object" ? prefs : {};
  next[key] = value;
  writeJson("zori.games.preferences.v1", next);
}
