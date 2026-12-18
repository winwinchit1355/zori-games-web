/* Zori Games — anonymous visitor/player counting (admin-only stats).
   A random UUID is created once and kept in LocalStorage
   (zori.games.visitor.v1); only that id + event type (+ game id on
   launch) is sent to /api/track. No personal data, and the counts are
   never shown on the public portal — Boss sees them in the admin.
   Fire-and-forget: failures (offline, file://, static hosting without
   the API) are silently ignored so the site never breaks. */
import { readJson, writeJson } from "./storage.js";

const VISITOR_KEY = "zori.games.visitor.v1";
const VISITOR_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function newVisitorId() {
  try {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
  } catch { /* fall through to manual UUID */ }
  // RFC 4122 v4 fallback for older browsers.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}

export function getVisitorId() {
  const saved = readJson(VISITOR_KEY, null);
  if (typeof saved === "string" && VISITOR_ID_RE.test(saved)) return saved;
  const id = newVisitorId();
  writeJson(VISITOR_KEY, id);
  return id;
}

function trackEvent(event, gameId) {
  try {
    if (!/^https?:$/.test(window.location.protocol)) return; // file:// etc.
    const body = { visitorId: getVisitorId(), event };
    if (gameId) body.gameId = gameId;
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
    }).catch(() => { /* counting must never break the site */ });
  } catch { /* ignore */ }
}

let pageViewSent = false;
/* Once per page load, whichever bundle/entry runs first. */
export function trackPageView() {
  if (pageViewSent) return;
  pageViewSent = true;
  trackEvent("page_view");
}

export function trackGamePlay(gameId) {
  if (typeof gameId === "string" && gameId) trackEvent("game_play", gameId);
}
