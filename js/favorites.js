/* Zori Games — favorites (zori.games.favorites.v1, game IDs only). */
import { readJson, writeJson } from "./storage.js";
const KEY = "zori.games.favorites.v1";
const listeners = new Set();
export function getFavorites() {
  const v = readJson(KEY, []);
  return Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string"))] : [];
}
export const isFavorite = (id) => getFavorites().includes(id);
export function toggleFavorite(id) {
  const ids = getFavorites();
  const i = ids.indexOf(id);
  if (i === -1) ids.push(id); else ids.splice(i, 1);
  writeJson(KEY, ids);
  listeners.forEach((fn) => fn(id, i === -1));
  return i === -1;
}
export function onFavoritesChange(fn) { listeners.add(fn); }
window.addEventListener("storage", (e) => { if (e.key === KEY) listeners.forEach((fn) => fn(null, null)); });
