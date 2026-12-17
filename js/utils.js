/* Zori Games — small shared helpers. */
export const esc = (v) => String(v == null ? "" : v)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
export const $ = (id) => document.getElementById(id);
export const FALLBACK_IMG = "assets/images/game-unavailable.svg";
export function isSafeUrl(url) {
  if (typeof url !== "string" || !url.trim()) return false;
  if (/^(javascript|data|vbscript):/i.test(url.trim())) return false;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) return true; // relative path
  try { const u = new URL(url); return u.protocol === "https:" || u.protocol === "http:"; }
  catch { return false; }
}
export function daysSince(dateStr) {
  if (!dateStr) return Infinity;
  const t = Date.parse(dateStr);
  return Number.isNaN(t) ? Infinity : (Date.now() - t) / 86400000;
}
export function formatDate(ts) {
  try { return new Date(ts).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); }
  catch { return ""; }
}
