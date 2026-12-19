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

/* Cookie backup of the same id: some in-app webviews clear
   LocalStorage between visits but keep cookies (and vice versa), and
   either one alone regenerating would count one device as many
   visitors. Read both, keep both in sync. */
const COOKIE_KEY = "zori_games_visitor";
function readCookieId() {
  try {
    const m = document.cookie.match(new RegExp("(?:^|; )" + COOKIE_KEY + "=([^;]*)"));
    const v = m ? decodeURIComponent(m[1]) : null;
    return v && VISITOR_ID_RE.test(v) ? v : null;
  } catch { return null; }
}
function writeCookieId(id) {
  try {
    document.cookie = COOKIE_KEY + "=" + encodeURIComponent(id) +
      "; Max-Age=31536000; Path=/; SameSite=Lax";
  } catch { /* ignore */ }
}

export function getVisitorId() {
  const saved = readJson(VISITOR_KEY, null);
  const fromStorage = typeof saved === "string" && VISITOR_ID_RE.test(saved) ? saved : null;
  const id = fromStorage || readCookieId() || newVisitorId();
  if (id !== fromStorage) writeJson(VISITOR_KEY, id);
  writeCookieId(id);
  return id;
}

function trackEvent(event, gameId) {
  try {
    if (!/^https?:$/.test(window.location.protocol)) return; // file:// etc.
    if (navigator.webdriver) return; // automated browsers are not visitors
    /* Canonical production host only: every Vercel preview URL is a
       different origin with empty storage, so tracking there counted
       the same device as a new visitor on every preview. Local dev
       and previews therefore never inflate the counts. If the portal
       moves to a custom domain, add it here. */
    if (window.location.hostname !== "zori-game-studio.vercel.app") return;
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
/* A "visit" is one browsing session, NOT every menu/page navigation
   (Boss, 2026-12-19: entering each menu was inflating Visits).
   sessionStorage survives page-to-page navigation in the same tab and
   is cleared when the tab closes; a session also expires after
   30 minutes without a page load. The first page of a session sends
   one "visit" event; every page still sends "page_view" so page
   views stay available as their own metric. */
const SESSION_KEY = "zori.games.session.v1";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;
function isNewSession(now) {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    const last = raw ? Number(JSON.parse(raw).last) : NaN;
    window.sessionStorage.setItem(SESSION_KEY, JSON.stringify({ last: now }));
    return !Number.isFinite(last) || now - last > SESSION_TIMEOUT_MS;
  } catch {
    /* sessionStorage unavailable (some webviews): fall back to the
       in-memory once-per-page-load guard only. */
    return true;
  }
}

/* Once per page load, whichever bundle/entry runs first. */
export function trackPageView() {
  if (pageViewSent) return;
  pageViewSent = true;
  if (isNewSession(Date.now())) trackEvent("visit");
  trackEvent("page_view");
}

export function trackGamePlay(gameId) {
  if (typeof gameId === "string" && gameId) trackEvent("game_play", gameId);
}
