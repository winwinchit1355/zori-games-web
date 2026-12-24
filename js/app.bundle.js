/* Generated classic bundle for file:// + static hosting. Source modules in js/. Regenerate: python tools/build-bundles.py */
(() => {
/* --- utils.js --- */
/* Zori Games — small shared helpers. */
const esc = (v) => String(v == null ? "" : v)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const $ = (id) => document.getElementById(id);
const FALLBACK_IMG = "assets/images/game-unavailable.svg";
function isSafeUrl(url) {
  if (typeof url !== "string" || !url.trim()) return false;
  if (/^(javascript|data|vbscript):/i.test(url.trim())) return false;
  if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) return true; // relative path
  try { const u = new URL(url); return u.protocol === "https:" || u.protocol === "http:"; }
  catch { return false; }
}
function daysSince(dateStr) {
  if (!dateStr) return Infinity;
  const t = Date.parse(dateStr);
  return Number.isNaN(t) ? Infinity : (Date.now() - t) / 86400000;
}
function formatDate(ts) {
  try { return new Date(ts).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }); }
  catch { return ""; }
}

/* --- storage.js --- */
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
function readJson(key, fallback) {
  try { const raw = rawGet(key); return raw == null ? fallback : JSON.parse(raw); }
  catch { return fallback; }
}
function writeJson(key, value) { rawSet(key, JSON.stringify(value)); }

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

const isPersistent = () => available;
function getPreference(key, fallback) {
  const prefs = readJson("zori.games.preferences.v1", {});
  return prefs && Object.prototype.hasOwnProperty.call(prefs, key) ? prefs[key] : fallback;
}
function setPreference(key, value) {
  const prefs = readJson("zori.games.preferences.v1", {});
  const next = prefs && typeof prefs === "object" ? prefs : {};
  next[key] = value;
  writeJson("zori.games.preferences.v1", next);
}

/* --- analytics.js --- */
/* Zori Games — anonymous visitor/player counting (admin-only stats).
   A random UUID is created once and kept in LocalStorage
   (zori.games.visitor.v1); only that id + event type (+ game id on
   launch) is sent to /api/track. No personal data, and the counts are
   never shown on the public portal — Boss sees them in the admin.
   Fire-and-forget: failures (offline, file://, static hosting without
   the API) are silently ignored so the site never breaks. */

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

function getVisitorId() {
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
function trackPageView() {
  if (pageViewSent) return;
  pageViewSent = true;
  if (isNewSession(Date.now())) trackEvent("visit");
  trackEvent("page_view");
}

function trackGamePlay(gameId) {
  if (typeof gameId === "string" && gameId) trackEvent("game_play", gameId);
}

/* --- guest.js --- */
/* Zori Games — guest identity: a random cute name + inline SVG avatar,
   created on first visit and kept in LocalStorage (zori.games.guest.v1).
   No account, no image files: the avatar is generated deterministically
   from the stored seed, so the same seed always draws the same avatar
   (the future leaderboard only needs to store name + seed). */

const GUEST_KEY = "zori.games.guest.v1";
const USER_KEY = "zori.games.user.v1";
/* Google Sign-In (Boss 2026-12-22): guest play stays free; logging in
   with Gmail ties records/scores to the Google account instead. */
const GOOGLE_CLIENT_ID = "222936561356-06p0tcaqodhas6q7iq3dgukivh3t5ba9.apps.googleusercontent.com";

function getUser() {
  const u = readJson(USER_KEY, null);
  if (u && typeof u.sub === "string" && /^\d{5,30}$/.test(u.sub) &&
      typeof u.name === "string" && u.name) return u;
  return null;
}

const NAME_RE = /^[^<>\u0000-\u001f\u007f]{1,32}$/;
const SEED_RE = /^[A-Za-z0-9_-]{1,64}$/;

/* Small deterministic PRNG: FNV-1a hash of the seed + mulberry32. */
function guestRng(seed) {
  let h = 0x811c9dc5;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const pick = (rng, list) => list[Math.floor(rng() * list.length)];

const NAME_FIRST = ["Mango", "Moon", "Star", "Bubble", "Peach", "Mint",
  "Honey", "Cloud", "Berry", "Mochi", "Sunny", "Lotus", "Cocoa", "Pudding",
  "Willow", "Bamboo"];
const NAME_SECOND = ["Cat", "Paw", "Bear", "Bunny", "Fox", "Panda",
  "Mango", "Star", "Moon", "Bean", "Cake", "Tiger", "Owl", "Frog",
  "Deer", "Koala"];

/* Cute guest name derived from the seed, e.g. "MangoCat42". */
function guestNameFromSeed(seed) {
  const rng = guestRng(`${seed}#name`);
  return `${pick(rng, NAME_FIRST)}${pick(rng, NAME_SECOND)}${10 + Math.floor(rng() * 90)}`;
}

const BG_COLORS = ["#FFE3EC", "#E3F2FD", "#E8F5E9", "#FFF3E0", "#F3E5F5",
  "#E0F7FA", "#FFF8E1", "#EDE7F6", "#FCE4EC", "#E0F2F1"];
const FACE_COLORS = ["#FFDFC4", "#F1C27D", "#E0AC69", "#C68642", "#FFE0B2",
  "#FFF3E0", "#F8BBD0", "#C8E6C9", "#BBDEFB", "#D1C4E9"];
const HAIR_COLORS = ["#5D4037", "#3E2723", "#F9A825", "#EF6C00", "#AD1457",
  "#6A1B9A", "#1565C0", "#2E7D32", "#00838F", "#4E342E"];

/* Inline SVG avatar string (64x64) generated from a seed. Variants:
   background colour/pattern, face colour, cat/bear/bunny/no ears,
   hair tuft or fringe, bow/star/flower/cap accessory, eyes, mouth,
   optional gold bell. Pure string building — safe to reuse anywhere
   (header chip today, leaderboard rows later). */
function avatarSvg(seed) {
  const rng = guestRng(seed);
  const bg = pick(rng, BG_COLORS);
  const face = pick(rng, FACE_COLORS);
  const hair = pick(rng, HAIR_COLORS);
  const ears = pick(rng, ["cat", "bear", "bunny", "none"]);
  const hairStyle = pick(rng, ["tuft", "fringe", "none"]);
  const accessory = pick(rng, ["bow", "star", "flower", "cap", "none", "none"]);
  const eyes = pick(rng, ["dots", "happy", "wink"]);
  const mouth = pick(rng, ["smile", "cat", "open"]);
  const pattern = pick(rng, ["dots", "stars", "none"]);
  const bell = rng() < 0.4;

  let deco = "";
  if (pattern === "dots") {
    for (let i = 0; i < 7; i++) {
      deco += `<circle cx="${(rng() * 64).toFixed(1)}" cy="${(rng() * 64).toFixed(1)}" r="${(1.6 + rng() * 2.2).toFixed(1)}" fill="#ffffff" opacity="0.55"/>`;
    }
  } else if (pattern === "stars") {
    for (let i = 0; i < 5; i++) {
      const x = 6 + rng() * 52, y = 6 + rng() * 52, r = 2 + rng() * 2;
      deco += `<path d="M${x.toFixed(1)} ${(y - r).toFixed(1)}l${(r * 0.35).toFixed(1)} ${(r * 0.75).toFixed(1)} ${(r * 0.8).toFixed(1)} ${(r * 0.1).toFixed(1)}-${(r * 0.6).toFixed(1)} ${(r * 0.55).toFixed(1)} ${(r * 0.15).toFixed(1)} ${(r * 0.8).toFixed(1)}-${(r * 0.7).toFixed(1)}-${(r * 0.4).toFixed(1)}-${(r * 0.7).toFixed(1)} ${(r * 0.4).toFixed(1)} ${(r * 0.15).toFixed(1)}-${(r * 0.8).toFixed(1)}-${(r * 0.6).toFixed(1)}-${(r * 0.55).toFixed(1)} ${(r * 0.8).toFixed(1)}-${(r * 0.1).toFixed(1)}Z" fill="#ffffff" opacity="0.7"/>`;
    }
  }

  let earSvg = "";
  if (ears === "cat") {
    earSvg = `<path d="M17 26 14 10l14 8Z" fill="${face}"/><path d="M47 26l3-16-14 8Z" fill="${face}"/>
      <path d="M18.5 22 17 14.5l8 4.5Z" fill="#F48FB1"/><path d="M45.5 22l1.5-7.5-8 4.5Z" fill="#F48FB1"/>`;
  } else if (ears === "bear") {
    earSvg = `<circle cx="16" cy="20" r="8" fill="${face}"/><circle cx="48" cy="20" r="8" fill="${face}"/>
      <circle cx="16" cy="20" r="4" fill="#F48FB1"/><circle cx="48" cy="20" r="4" fill="#F48FB1"/>`;
  } else if (ears === "bunny") {
    earSvg = `<ellipse cx="20" cy="12" rx="5.5" ry="12" fill="${face}" transform="rotate(-10 20 12)"/>
      <ellipse cx="44" cy="12" rx="5.5" ry="12" fill="${face}" transform="rotate(10 44 12)"/>
      <ellipse cx="20" cy="13" rx="2.6" ry="8" fill="#F48FB1" transform="rotate(-10 20 13)"/>
      <ellipse cx="44" cy="13" rx="2.6" ry="8" fill="#F48FB1" transform="rotate(10 44 13)"/>`;
  }

  let hairSvg = "";
  if (hairStyle === "tuft") {
    hairSvg = `<path d="M26 19q2-8 7-9-1 4 1 6 3-5 7-5-2 3-1 7-7-3-14 1Z" fill="${hair}"/>`;
  } else if (hairStyle === "fringe") {
    hairSvg = `<path d="M13.5 33a19 19 0 0 1 37 0q-4-7-9-6-3 4-9.5 4T22.5 27q-5-1-9 6Z" fill="${hair}"/>`;
  }

  let accessorySvg = "";
  if (accessory === "bow") {
    accessorySvg = `<g transform="translate(46 17)"><path d="M0 0-9-5v10Z" fill="#FF6B81"/><path d="M0 0l9-5v10Z" fill="#FF6B81"/><circle r="3" fill="#E8435F"/></g>`;
  } else if (accessory === "star") {
    accessorySvg = `<path d="M47 10l1.8 3.9 4.2.5-3.1 2.9.8 4.2-3.7-2-3.7 2 .8-4.2-3.1-2.9 4.2-.5Z" fill="#FFBE0B" stroke="#E09F00" stroke-width="0.8"/>`;
  } else if (accessory === "flower") {
    accessorySvg = `<g transform="translate(17 18)">${[0, 72, 144, 216, 288].map((a) =>
      `<ellipse cx="0" cy="-4.6" rx="3" ry="4.6" fill="#F8BBD0" transform="rotate(${a})"/>`).join("")}<circle r="2.8" fill="#FFBE0B"/></g>`;
  } else if (accessory === "cap") {
    accessorySvg = `<path d="M14 27a18 18 0 0 1 36 0Z" fill="${hair}"/><rect x="10" y="25.5" width="44" height="4.5" rx="2.25" fill="${hair}" opacity="0.75"/>`;
  }

  const eyeDot = (cx) => `<circle cx="${cx}" cy="37" r="2.3" fill="#33304D"/><circle cx="${cx + 0.8}" cy="36.2" r="0.8" fill="#ffffff"/>`;
  const eyeArc = (cx) => `<path d="M${cx - 3} 38q3-4 6 0" fill="none" stroke="#33304D" stroke-width="2" stroke-linecap="round"/>`;
  const eyesSvg = eyes === "happy" ? eyeArc(24) + eyeArc(40)
    : eyes === "wink" ? eyeDot(24) + eyeArc(40)
    : eyeDot(24) + eyeDot(40);

  const mouthSvg = mouth === "cat"
    ? `<path d="M26 44q3 3 6 0 3 3 6 0" fill="none" stroke="#33304D" stroke-width="1.8" stroke-linecap="round"/>`
    : mouth === "open"
    ? `<ellipse cx="32" cy="45" rx="3.2" ry="3.8" fill="#8D3B4F"/><ellipse cx="32" cy="46.8" rx="2" ry="1.6" fill="#F48FB1"/>`
    : `<path d="M27 43.5q5 4.5 10 0" fill="none" stroke="#33304D" stroke-width="2" stroke-linecap="round"/>`;

  return `<svg viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">` +
    `<rect width="64" height="64" fill="${bg}"/>${deco}${earSvg}` +
    `<circle cx="32" cy="37" r="19" fill="${face}"/>${hairSvg}${accessorySvg}` +
    `<ellipse cx="19.5" cy="43" rx="4" ry="2.6" fill="#FF9EBB" opacity="0.55"/>` +
    `<ellipse cx="44.5" cy="43" rx="4" ry="2.6" fill="#FF9EBB" opacity="0.55"/>` +
    `${eyesSvg}${mouthSvg}` +
    (bell ? `<circle cx="32" cy="57.5" r="4" fill="#FFBE0B" stroke="#E09F00" stroke-width="1"/><circle cx="32" cy="58.8" r="1.1" fill="#8A6100"/>` : "") +
    `</svg>`;
}

function randomSeed() {
  const alphabet = "abcdefghijklmnopqrstuvwxyz0123456789";
  let seed = "";
  try {
    const bytes = new Uint8Array(10);
    window.crypto.getRandomValues(bytes);
    bytes.forEach((b) => { seed += alphabet[b % alphabet.length]; });
  } catch {
    for (let i = 0; i < 10; i++) seed += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return seed;
}

/* The stored guest, created on first visit only. A corrupt/foreign
   value is replaced with a fresh guest. */
function getGuest() {
  const user = getUser();
  if (user) {
    return {
      name: (user.displayName || user.name).replace(/[<>\u0000-\u001f\u007f]/g, "").slice(0, 32) || "Player",
      seed: "g" + user.sub,
      picture: user.picture || "",
      google: true,
    };
  }
  const saved = readJson(GUEST_KEY, null);
  if (saved && typeof saved.name === "string" && NAME_RE.test(saved.name) &&
      typeof saved.seed === "string" && SEED_RE.test(saved.seed)) {
    return { name: saved.name, seed: saved.seed };
  }
  const seed = randomSeed();
  const guest = { name: guestNameFromSeed(seed), seed };
  writeJson(GUEST_KEY, guest);
  return guest;
}

/* Header order: search lens, heart, avatar (menu button stays last on
   mobile). Every page shares the static header, so inject the chip. */
function initGuestHeader() {
  const actions = document.querySelector(".header-actions");
  if (!actions || actions.querySelector(".guest-chip")) return;
  const guest = getGuest();
  const chip = document.createElement("span");
  chip.className = "guest-chip";
  chip.title = `Playing as ${guest.name}`;
  chip.setAttribute("aria-label", `Guest profile: ${guest.name}`);
  chip.innerHTML = `<span class="guest-avatar">${guest.picture
      ? `<img src="${esc(guest.picture)}" alt="" referrerpolicy="no-referrer">`
      : avatarSvg(guest.seed)}</span>` +
    `<span class="guest-name">${esc(guest.name)}</span>`;
  const menuBtn = actions.querySelector(".menu-btn");
  if (menuBtn) actions.insertBefore(chip, menuBtn);
  else actions.append(chip);
  chip.setAttribute("role", "button");
  chip.tabIndex = 0;
  chip.onkeydown = e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); chip.click(); } };
  chip.title = guest.name;
  chip.onclick = (e) => { e.stopPropagation(); toggleProfileMenu(chip, guest); };
  if (!guest.google) {

    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      try {
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          /* FedCM account chooser instead of a popup window: popup
             blockers killed the GSI popup (Boss console 2026-12-24,
             "[GSI_LOGGER]: Failed to open popup window"). Browsers
             without FedCM fall back to the popup automatically. */
          use_fedcm_for_button: true,
          ux_mode: "popup",
          callback: async ({credential}) => {
            try {
              const {profile} = await window.ZoriPets.api({type:"login",credential});
              writeJson(USER_KEY, profile);
              location.reload();
            } catch { alert("Sign-in unavailable. Your guest progress is still saved."); }
          },
        });
        window.zoriLoginReady = true;
        renderLogin();
      } catch { /* GIS unavailable: guest play continues */ }
    };
    script.onerror = () => {
      const slot = document.querySelector(".google-login");
      if (slot) slot.textContent = "Google Sign In မရသေးဘူး — Guest အနေနဲ့ ဆော့လို့ရတယ်";
    };
    document.head.append(script);
  }
}

window.ZoriGuest = { getGuest, avatarSvg, guestNameFromSeed };
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initGuestHeader, { once: true });
} else {
  initGuestHeader();
}

const GAME_NAMES = {
  "perfect-pour": "💧 ရေအတိအကျ လောင်းမယ်",
  "mango-catcher": "🥭 အသီးဖမ်းမယ်",
};

/* Profile dropdown: rename + my scores (+ Google logout). */
function renderLogin() {
  const slot = document.querySelector(".google-login");
  if (!slot || !window.zoriLoginReady) return;
  /* Measure before clearing: the slot is inline-flex, so emptying it
     first collapses clientWidth to 0 and GSI renders a 0-width,
     unclickable button (Boss report 2026-12-24). */
  const menuWidth = slot.closest(".profile-menu")?.clientWidth || 320;
  const width = Math.max(200, Math.min(280, menuWidth - 32));
  slot.textContent = "";
  google.accounts.id.renderButton(slot, {
    type:"standard", theme:"filled_blue", size:"large", shape:"pill",
    width
  });
}
function toggleProfileMenu(chip, guest) {
  document.querySelector(".profile-menu")?.remove();
  const user = getUser();
  const menu = document.createElement("div");
  menu.className = "profile-menu";
  menu.innerHTML =
    `<div class="profile-head"><span class="guest-avatar">${guest.picture
      ? `<img src="${esc(guest.picture)}" alt="" referrerpolicy="no-referrer">`
      : avatarSvg(guest.seed)}</span><div><strong>${esc(guest.name)}</strong>` +
    (user?.email ? `<small>${esc(user.email)}</small>` : `<small>Guest</small>`) +
    `</div></div>` +
    `<label class="profile-label">နာမည်ပြောင်းရန် / Name</label>` +
    `<div class="profile-rename"><input maxlength="32" value="${esc(guest.name)}">` +
    `<button type="button">သိမ်းမယ်</button></div>` +
    `<div class="profile-label">🏆 ကျွန်တော့် Score များ</div>` +
    `<div class="profile-scores">ခဏစောင့်ပါ…</div>` +
    (user ? `<button type="button" class="profile-logout">Google ထွက်မယ် / Log out</button>` : "");
  if (!user) menu.insertAdjacentHTML("afterbegin", '<div class="google-login">Google Sign In unavailable</div>' +
    '<small class="google-login-hint">Popup blocked ဖြစ်ရင် browser settings မှာ ဒီ site အတွက် popups Allow လုပ်ပေးပါ</small>');
  document.body.append(menu);
  renderLogin();
  const r = chip.getBoundingClientRect();
  menu.style.top = (r.bottom + 8) + "px";
  menu.style.right = Math.max(8, innerWidth - r.right) + "px";
  menu.onclick = (e) => e.stopPropagation();
  document.addEventListener("click", () => menu.remove(), { once: true });
  const input = menu.querySelector("input");
  menu.querySelector(".profile-rename button").onclick = () => {
    const name = input.value.trim().slice(0, 32);
    if (!name || /[<>\u0000-\u001f\u007f]/.test(name)) { input.focus(); return; }
    if (user) writeJson(USER_KEY, { ...user, displayName: name });
    else {
      const saved = readJson(GUEST_KEY, null) || {};
      writeJson(GUEST_KEY, { ...saved, name, seed: guest.seed });
    }
    location.reload();
  };
  const logout = menu.querySelector(".profile-logout");
  if (logout) logout.onclick = async () => {
    try { await window.ZoriPets.api({type:"logout"}); } catch { /* clear local profile even offline */ }
    try { localStorage.removeItem(USER_KEY); } catch { /* ignore */ }
    location.reload();
  };
  fetch(`/api/scores?me=${encodeURIComponent(guest.seed)}`)
    .then((res) => res.ok ? res.json() : Promise.reject())
    .then((d) => {
      const box = menu.querySelector(".profile-scores");
      if (!box) return;
      box.innerHTML = d.scores?.length
        ? d.scores.map((s) =>
            `<div class="profile-score"><span>${esc(GAME_NAMES[s.gameId] || s.gameId)}</span>` +
            `<strong>${Number(s.score).toLocaleString()}</strong><small>Rank #${s.rank}</small></div>`).join("")
        : "Score မရှိသေးဘူး — ဆော့ကြည့်ပါ 🎮";
    })
    .catch(() => {
      const box = menu.querySelector(".profile-scores");
      if (box) box.textContent = "Score ကြည့်လို့မရသေးဘူး";
    });
}

/* --- favorites.js --- */
/* Zori Games — favorites (zori.games.favorites.v1, game IDs only). */
const KEY_favorites = "zori.games.favorites.v1";
const listeners = new Set();
function getFavorites() {
  const v = readJson(KEY_favorites, []);
  return Array.isArray(v) ? [...new Set(v.filter((x) => typeof x === "string"))] : [];
}
const isFavorite = (id) => getFavorites().includes(id);
function toggleFavorite(id) {
  const ids = getFavorites();
  const i = ids.indexOf(id);
  if (i === -1) ids.push(id); else ids.splice(i, 1);
  writeJson(KEY_favorites, ids);
  listeners.forEach((fn) => fn(id, i === -1));
  return i === -1;
}
function onFavoritesChange(fn) { listeners.add(fn); }
window.addEventListener("storage", (e) => { if (e.key === KEY_favorites) listeners.forEach((fn) => fn(null, null)); });

/* --- history.js --- */
/* Zori Games — recently played (zori.games.recent.v1, max 20, deduped). */
const KEY_history = "zori.games.recent.v1";
const LIMIT = 20;
function getRecent() {
  const v = readJson(KEY_history, []);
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
function recordPlayed(id) {
  const next = [{ id, playedAt: Date.now() }, ...getRecent().filter((e) => e.id !== id)];
  writeJson(KEY_history, next.slice(0, LIMIT));
}
function clearRecent() { writeJson(KEY_history, []); }

/* --- progress.js --- */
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
function getProgress(gameId) {
  if (typeof gameId !== "string" || !GAME_ID_RE.test(gameId)) return emptyEntry();
  return readAll()[gameId] || emptyEntry();
}
function getAllProgress() { return readAll(); }

/* Count one launch/play session. Returns the updated entry or null. */
function recordPlay(gameId, level) {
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
function recordScore(gameId, score, level, options) {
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

function clearProgress(gameId) {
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

/* --- games.js --- */
/* Zori Games — catalog/settings/categories loading + validation. */

const STATUSES = ["coming-soon", "testing", "published", "maintenance", "in-development", "early-access", "released"];
const COLLECTIONS = ["mini", "original"];
const LAUNCH_MODES = ["external", "embedded", "self-hosted"];
const ORIENTATIONS = ["portrait", "landscape", "responsive"];
const ASPECT_RATIOS = ["9:16", "16:9", "4:3", "1:1"];
const STATUS_LABELS = {
  "coming-soon": "Coming Soon", "testing": "Testing",
  "published": "Play Now", "maintenance": "Maintenance",
  "in-development": "In Development", "early-access": "Early Access",
  "released": "Released"
};
const gameHref = (game) => game.collection === "original"
  ? `original.html?game=${encodeURIComponent(game.id)}`
  : `play.html?game=${encodeURIComponent(game.id)}`;
const DEFAULT_SETTINGS = {
  siteName: "Zori Games", studioName: "Zori Game Studio", tagline: "Small Games. Big Fun.",
  defaultLanguage: "en",
  socialLinks: { facebook: null, tiktok: null, youtube: null },
  features: { favorites: true, recentlyPlayed: true, search: true, categories: true, sharing: true, darkMode: false },
  feedback: { googleFormUrl: null, email: null, endpoint: null }
};

function normalizeGame(game, categories) {
  if (!game || typeof game.id !== "string" || !/^[a-z0-9][a-z0-9-]*$/.test(game.id)) return null;
  if (typeof game.title !== "string" || !game.title) return null;
  if (!STATUSES.includes(game.status) || !LAUNCH_MODES.includes(game.launchMode)) return null;
  const category = typeof game.category === "string" && game.category ? game.category.toLowerCase() : "casual";
  const cat = (categories || []).find((c) => c.id === category);
  const controls = game.controls && typeof game.controls === "object"
    ? { desktop: String(game.controls.desktop || ""), mobile: String(game.controls.mobile || "") }
    : { desktop: typeof game.controls === "string" ? game.controls : "", mobile: "" };
  const collection = game.collection === "originals" ? "original"
    : (COLLECTIONS.includes(game.collection) ? game.collection : "mini");
  return {
    ...game,
    collection,
    spotlight: game.spotlight === true,
    hidden: game.hidden === true,
    screenshots: Array.isArray(game.screenshots) ? game.screenshots.filter((x) => isSafeUrl(x)) : [],
    characters: Array.isArray(game.characters) ? game.characters : [],
    features: Array.isArray(game.features) ? game.features : [],
    updates: Array.isArray(game.updates) ? game.updates : [],
    downloadLinks: Array.isArray(game.downloadLinks) ? game.downloadLinks.filter((d) => d && isSafeUrl(d.url)) : [],
    trailer: isSafeUrl(game.trailer) ? game.trailer : null,
    category,
    categoryLabel: cat ? cat.label : category.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    description: typeof game.description === "string" ? game.description : "",
    tags: Array.isArray(game.tags) ? game.tags.filter((t) => typeof t === "string") : [],
    thumbnail: isSafeUrl(game.thumbnail) ? game.thumbnail : FALLBACK_IMG,
    banner: isSafeUrl(game.banner) ? game.banner : (isSafeUrl(game.thumbnail) ? game.thumbnail : FALLBACK_IMG),
    orientation: ORIENTATIONS.includes(game.orientation) ? game.orientation : "portrait",
    aspectRatio: ASPECT_RATIOS.includes(game.aspectRatio) ? game.aspectRatio : "9:16",
    gameUrl: isSafeUrl(game.gameUrl) ? game.gameUrl : null,
    releaseDate: game.releaseDate || null,
    updatedAt: game.updatedAt || null,
    instructions: Array.isArray(game.instructions) ? game.instructions
      : (Array.isArray(game.howToPlay) ? game.howToPlay : []),
    controls
  };
}

/* Hidden games stay in the catalog (data/detail/assets kept) but are
   filtered out of every listing, search and showcase display. */
const isVisible = (game) => game.hidden !== true;

const isPlayable = (game) =>
  (["published", "testing", "early-access", "released"].includes(game.status)) && !!game.gameUrl && isSafeUrl(game.gameUrl);

function availability(game) {
  if (game.status === "maintenance") return { label: "Temporarily Unavailable", playable: false };
  if (game.status === "in-development") return { label: "Learn More", playable: false };
  if (game.status === "coming-soon") return { label: "View Details", playable: false };
  if (!game.gameUrl) return { label: "Not available yet", playable: false };
  return { label: game.status === "testing" ? "Play Test Version" : "Play Now", playable: true };
}


/* Embedded fallback so the portal also works opened as file:// (fetch blocked). */
const FALLBACK_GAMES = [
  {
    "id": "mango-catcher",
    "title": "Fruit Catcher",
    "titleMm": "အသီးဖမ်းမယ်",
    "description": "Catch only the target fruit each round — mango, apple, orange or grape. Wrong fruit costs a life, a stone ends the game!",
    "descriptionMm": "တစ်ပွဲချင်း target အသီးကိုပဲ ဖမ်းပါ။ အသီးမှားဖမ်းရင် အသက်လျော့၊ ကျောက်ခဲထိရင် game over!",
    "category": "casual",
    "tags": [
      "fruit",
      "catch",
      "arcade",
      "myanmar",
      "အသီး"
    ],
    "thumbnail": "assets/thumbnails/mango-catcher.png",
    "banner": "assets/banners/mango-catcher.png",
    "orientation": "portrait",
    "aspectRatio": "9:16",
    "featured": true,
    "status": "published",
    "launchMode": "self-hosted",
    "gameUrl": "games/mango-catcher/index.html",
    "version": "0.1.0",
    "releaseDate": "2026-12-17",
    "updatedAt": "2026-12-17",
    "platforms": [
      "web"
    ],
    "controls": {
      "desktop": "Use A/D, arrow keys or mouse drag.",
      "mobile": "Drag your finger left and right."
    },
    "instructions": [
      "Each round shows a target fruit: mango, apple, orange or grape.",
      "Catch only the target fruit for +10 points.",
      "Catching a wrong fruit loses 1 life. Catching a stone ends the game.",
      "Fruits fall faster and more often the longer you play.",
      "ESC or the pause button pauses the game."
    ],
    "collection": "mini",
    "instructionsMy": [
      "တစ်ပွဲချင်း target အသီး (သရက်/ပန်းသီး/လိမ္မော်/စပျစ်) ပြမယ်။",
      "Target အသီးကိုပဲ ဖမ်းရင် +10 မှတ်။",
      "အသီးမှားဖမ်းရင် အသက် ၁ လျော့၊ ကျောက်ခဲထိရင် game over။",
      "ကြာလာလေ အသီးကျ မြန်လေ များလေ။",
      "ESC သို့မဟုတ် pause ခလုတ်နဲ့ ရပ်နိုင်တယ်။"
    ]
  },
  {
    "id": "perfect-pour",
    "title": "Perfect Pour",
    "titleMm": "ရေအတိအကျ လောင်းမယ်",
    "description": "Drag to tilt the pitcher and fill the glass into the green target zone before time runs out. One overflow ends the game!",
    "descriptionMm": "Drag ဆွဲပြီး ကရားစောင်းကာ အချိန်မကုန်ခင် ဖန်ခွက်ကို အစိမ်း target zone အထိ ဖြည့်ပါ။ တစ်ကြိမ်လျှံရင် game over!",
    "category": "casual",
    "tags": [
      "pour",
      "precision",
      "skill",
      "water",
      "myanmar",
      "ရေ"
    ],
    "thumbnail": "assets/thumbnails/perfect-pour.png",
    "banner": "assets/banners/perfect-pour.png",
    "orientation": "portrait",
    "aspectRatio": "9:16",
    "featured": false,
    "status": "published",
    "launchMode": "self-hosted",
    "gameUrl": "games/perfect-pour/index.html",
    "version": "0.1.0",
    "releaseDate": "2026-12-21",
    "updatedAt": "2026-12-21",
    "platforms": [
      "web"
    ],
    "controls": {
      "desktop": "Press and drag anywhere — drag distance tilts the pitcher. Release to stop pouring.",
      "mobile": "Touch and drag anywhere — drag distance tilts the pitcher. Release to stop pouring."
    },
    "instructions": [
      "Press anywhere and drag: the farther you drag, the more the pitcher tilts.",
      "Fill the glass into the green target zone before the timer ends.",
      "Overflow or run out of time and the game is over.",
      "Each level gives less time and a higher target."
    ],
    "collection": "mini",
    "instructionsMy": [
      "နေရာရာနှိပ်ပြီး drag ဆွဲပါ — ဝေးဝေးဆွဲလေ ကရားပိုစောင်းလေ။",
      "အချိန်မကုန်ခင် ဖန်ခွက်ကို အစိမ်း target zone အထိ ဖြည့်ပါ။",
      "လျှံရင် ဒါမှမဟုတ် အချိန်ကုန်ရင် game over။",
      "Level တက်လေ အချိန်နည်းပြီး target ပိုမြင့်လေ။"
    ]
  },
  {
    "id": "thaton-valley",
    "title": "Thaton Valley",
    "titleMm": "သထုံချိုင့်ဝှမ်း",
    "description": "A cozy farming and life-sim adventure set in Thaton, Mon State. Grow crops, cook Myanmar dishes and rebuild your family farm.",
    "category": "simulation",
    "collection": "original",
    "tags": [
      "farming",
      "life-sim",
      "myanmar",
      "thaton",
      "adventure"
    ],
    "thumbnail": "assets/thumbnails/thaton-valley.jpg",
    "banner": "assets/banners/thaton-valley.jpg",
    "orientation": "portrait",
    "aspectRatio": "9:16",
    "featured": false,
    "status": "in-development",
    "launchMode": "external",
    "gameUrl": null,
    "version": "0.1.0",
    "releaseDate": null,
    "updatedAt": null,
    "platforms": [],
    "spotlight": true,
    "hidden": true,
    "genre": "Farming / Life Simulation",
    "trailer": null,
    "screenshots": [],
    "characters": [],
    "downloadLinks": [],
    "story": null,
    "features": [],
    "updates": [],
    "releaseInfo": null
  }
];
const FALLBACK_CATEGORIES = [
  { "id": "casual", "label": "Casual", "labelMm": "ပေါ့ပေါ့ပါးပါး" },
  { "id": "arcade", "label": "Arcade", "labelMm": "အာကေး" },
  { "id": "puzzle", "label": "Puzzle", "labelMm": "ပဟေဠိ" },
  { "id": "adventure", "label": "Adventure", "labelMm": "စွန့်စားခန်း" },
  { "id": "simulation", "label": "Simulation", "labelMm": "တုပဖန်တီး" },
  { "id": "strategy", "label": "Strategy", "labelMm": "ဗျူဟာ" },
  { "id": "sports", "label": "Sports", "labelMm": "အားကစား" }
];

async function fetchJson(path, fallback) {
  try {
    const res = await fetch(path, { cache: "no-cache" });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } catch { return fallback; }
}

async function loadSiteData() {
  const [settingsRaw, categoriesRaw, catalogRaw] = await Promise.all([
    fetchJson("data/settings.json", null),
    fetchJson("data/categories.json", FALLBACK_CATEGORIES),
    fetchJson("data/games.json", FALLBACK_GAMES)
  ]);
  const settings = {
    ...DEFAULT_SETTINGS, ...(settingsRaw || {}),
    socialLinks: { ...DEFAULT_SETTINGS.socialLinks, ...((settingsRaw || {}).socialLinks || {}) },
    features: { ...DEFAULT_SETTINGS.features, ...((settingsRaw || {}).features || {}) },
    feedback: { ...DEFAULT_SETTINGS.feedback, ...((settingsRaw || {}).feedback || {}) }
  };
  const categories = (Array.isArray(categoriesRaw) ? categoriesRaw : [])
    .filter((c) => c && typeof c.id === "string" && typeof c.label === "string");
  const seen = new Set(); const games = [];
  for (const raw of catalogRaw) {
    const game = normalizeGame(raw, categories);
    if (!game) { console.warn("Skipping invalid catalog entry", raw && raw.id); continue; }
    if (seen.has(game.id)) { console.warn("Skipping duplicate game id", game.id); continue; }
    seen.add(game.id); games.push(game);
  }
  return { settings, categories, games };
}

/* --- search.js --- */
/* Zori Games — client-side search + category filtering (pure logic). */
const normalize = (t) => String(t || "").toLowerCase().trim();
function matchesQuery(game, query) {
  const q = normalize(query);
  if (!q) return true;
  const haystack = [game.title, game.titleMm, game.description, game.descriptionMm,
    game.category, game.categoryLabel, ...(Array.isArray(game.tags) ? game.tags : [])]
    .map(normalize).join(" ");
  return q.split(/\s+/).every((word) => haystack.includes(word));
}
function filterGames(games, query, category) {
  return games.filter((g) =>
    (!category || category === "all" || g.category === category) && matchesQuery(g, query));
}

/* --- share.js --- */
/* Zori Games — share: Web Share API, clipboard, manual-copy dialog fallback. */

function manualFallback(url) {
  let dialog = document.getElementById("share-dialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "share-dialog";
    dialog.setAttribute("aria-label", "Copy game link");
    document.body.appendChild(dialog);
  }
  dialog.innerHTML = `<h2>Copy this link</h2>
    <label>Game link<input type="text" readonly value="${esc(url)}" id="share-url-input"></label>
    <div class="dialog-actions"><button type="button" class="btn btn-ghost" id="share-close">Close</button>
    <button type="button" class="btn" id="share-copy">Copy</button></div>`;
  dialog.querySelector("#share-close").addEventListener("click", () => dialog.close());
  dialog.querySelector("#share-copy").addEventListener("click", async () => {
    const input = dialog.querySelector("#share-url-input");
    input.select();
    try { await navigator.clipboard.writeText(url); toast("Link copied!"); dialog.close(); }
    catch { document.execCommand && document.execCommand("copy"); toast("Link selected — press Ctrl+C to copy"); }
  });
  if (typeof dialog.showModal === "function") dialog.showModal();
  else dialog.setAttribute("open", "");
  const input = dialog.querySelector("#share-url-input");
  input.focus(); input.select();
}

async function shareGame(game) {
  const url = new URL(`play.html?game=${encodeURIComponent(game.id)}`, window.location.href).href;
  const text = `Can you beat my score in ${game.title}? 🥭 Play now on Zori Games!`;
  if (navigator.share) {
    try { await navigator.share({ title: `${game.title} — Zori Games`, text, url }); return; }
    catch (e) { if (e && e.name === "AbortError") return; /* fall through */ }
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try { await navigator.clipboard.writeText(url); toast("Link copied! Share it with friends 🎮"); return; }
    catch { /* fall through to manual */ }
  }
  manualFallback(url);
}

/* --- components.js --- */
/* Zori Games — shared UI: shell (header/footer/bottom nav), cards, states, toast. */

let toastTimer = null;
function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

const heartSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.5 2.5 11.8 2.5 8.3 2.5 5.4 4.7 3.5 7.3 3.5c1.9 0 3.6 1 4.7 2.7 1.1-1.7 2.8-2.7 4.7-2.7 2.6 0 4.8 1.9 4.8 4.8 0 3.5-2.5 7.2-9.5 12.7Z"/></svg>`;
function favButton(game) {
  const fav = isFavorite(game.id);
  return `<button type="button" class="fav-btn${fav ? " is-fav" : ""}" data-fav="${esc(game.id)}"
    aria-pressed="${fav}" aria-label="${fav ? "Remove" : "Add"} ${esc(game.title)} ${fav ? "from" : "to"} favorites">${heartSvg}</button>`;
}

function badgesHtml(game) {
  const out = [`<span class="badge badge-category">${esc(game.categoryLabel)}</span>`];
  if (game.featured) out.push(`<span class="badge badge-featured">★ Featured</span>`);
  if (game.status !== "published") out.push(`<span class="badge badge-${esc(game.status)}">${esc(STATUS_LABELS[game.status])}</span>`);
  if (daysSince(game.releaseDate) <= 30) out.push(`<span class="badge badge-new">New</span>`);
  else if (game.updatedAt && game.releaseDate && game.updatedAt > game.releaseDate && daysSince(game.updatedAt) <= 30)
    out.push(`<span class="badge badge-updated">Updated</span>`);
  return out.join("");
}

function cardHtml(game) {
  const avail = availability(game);
  const href = gameHref(game);
  return `<article class="game-card">
    <a href="${href}" aria-label="${esc(game.title)} details">
      <img class="game-card-thumb" src="${esc(game.thumbnail)}" alt="${esc(game.title)} artwork"
        width="600" height="600" loading="lazy" decoding="async" data-fallback>
    </a>
    <div class="game-card-body">
      <h3>${esc(game.title)}</h3>
      ${game.titleMm ? `<p class="game-card-title-mm">${esc(game.titleMm)}</p>` : ""}
      <p class="game-card-desc">${esc(game.description)}</p>
      <div class="game-card-meta">${badgesHtml(game)}</div>
      <div class="game-card-actions">
        <a class="btn${avail.playable ? "" : " btn-ghost"}" href="${href}">${avail.playable ? "▶ " : ""}${esc(avail.label)}</a>
        ${favButton(game)}
      </div>
    </div></article>`;
}
const renderGrid = (container, games) => { container.innerHTML = games.map(cardHtml).join(""); };

function stateBox(image, title, message, actionHtml = "") {
  return `<div class="state-box">
    ${image ? `<img src="${esc(image)}" alt="" width="400" height="300" loading="lazy">` : ""}
    <h2>${esc(title)}</h2><p>${esc(message)}</p>${actionHtml}</div>`;
}
const loadingBox = (message = "Loading games…") =>
  `<div class="state-box" role="status"><div class="spinner" aria-hidden="true"></div><p>${esc(message)}</p></div>`;

/* Image fallback + favorite toggling (delegated, works on every page). */
function updateFavCount() {
  const n = getFavorites().length;
  document.querySelectorAll("[data-fav-count]").forEach((el) => {
    el.textContent = n ? String(n) : ""; el.hidden = n === 0;
  });
}
let delegated = false;
function initDelegation(onFavChange) {
  if (!delegated) {
    delegated = true;
    document.addEventListener("error", (e) => {
      const img = e.target;
      if (img && img.tagName === "IMG" && img.hasAttribute("data-fallback") && !img.dataset.fellBack) {
        img.dataset.fellBack = "1"; img.src = FALLBACK_IMG;
      }
    }, true);
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-fav]");
      if (!btn) return;
      const nowFav = toggleFavorite(btn.getAttribute("data-fav"));
      toast(nowFav ? "Added to favorites ♥" : "Removed from favorites");
    });
    onFavoritesChange(() => {
      updateFavCount();
      document.querySelectorAll("[data-fav]").forEach((btn) => {
        const fav = isFavorite(btn.getAttribute("data-fav"));
        btn.classList.toggle("is-fav", fav);
        btn.setAttribute("aria-pressed", String(fav));
      });
    });
    const updateOnline = () => {
      let banner = document.getElementById("offline-banner");
      if (!navigator.onLine && !banner) {
        banner = document.createElement("div");
        banner.id = "offline-banner"; banner.className = "offline-banner"; banner.setAttribute("role", "alert");
        banner.textContent = "You are offline. Some games may not load.";
        document.body.prepend(banner);
      } else if (navigator.onLine && banner) banner.remove();
    };
    window.addEventListener("online", updateOnline);
    window.addEventListener("offline", updateOnline);
    updateOnline();
    document.addEventListener("fullscreenchange", () =>
      document.body.classList.toggle("is-fullscreen", !!document.fullscreenElement));
  }
  updateFavCount();
  if (typeof onFavChange === "function") onFavoritesChange(onFavChange);
}

/* Apply settings.json to the static shell: names, tagline, socials, feature visibility. */
function applySettings(settings) {
  document.querySelectorAll("[data-site-name]").forEach((el) => { el.textContent = settings.siteName; });
  document.querySelectorAll("[data-studio-name]").forEach((el) => { el.textContent = settings.studioName; });
  document.querySelectorAll("[data-tagline]").forEach((el) => { el.textContent = settings.tagline; });
  document.querySelectorAll("[data-year]").forEach((el) => { el.textContent = String(new Date().getFullYear()); });
  const socials = document.getElementById("social-links");
  if (socials) {
    const links = Object.entries(settings.socialLinks || {})
      .filter(([, url]) => url && isSafeUrl(url))
      .map(([name, url]) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name[0].toUpperCase() + name.slice(1))}</a>`);
    socials.innerHTML = links.join("");
    socials.hidden = links.length === 0;
  }
  const f = settings.features || {};
  document.querySelectorAll("[data-feature]").forEach((el) => {
    if (f[el.getAttribute("data-feature")] === false) el.hidden = true;
  });
}

/* ---------- Global shell: search modal + hamburger ---------- */
let shellReady = false;
function initShell(data) {
  updateFavCount();
  if (shellReady) return; shellReady = true;

  const menuBtn = document.getElementById("menu-btn");
  const menu = document.getElementById("mobile-menu");
  if (menuBtn && menu) {
    menuBtn.addEventListener("click", () => {
      const open = menu.hidden;
      menu.hidden = !open;
      menuBtn.setAttribute("aria-expanded", String(open));
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => {
      menu.hidden = true; menuBtn.setAttribute("aria-expanded", "false");
    }));
  }
  const dialog = document.getElementById("search-dialog");
  const input = document.getElementById("global-search-input");
  const results = document.getElementById("search-results");
  if (!dialog || !input || !results) return;
  let activeIdx = -1;
  const renderResults = () => {
    const q = input.value.trim();
    activeIdx = -1;
    if (!q) { results.innerHTML = `<p class="search-hint">Search Mini Games and Zori Originals… ဂိမ်းရှာမယ်</p>`; return; }
    const hits = (data ? data.games : []).filter((g) => isVisible(g) && matchesQuery(g, q));
    if (!hits.length) {
      results.innerHTML = `<p class="search-hint">No games found for “${esc(q)}”. ရှာမတွေ့ပါ။</p>`; return;
    }
    const group = (label, list) => list.length ? `<h3 class="search-group">${label}</h3>` +
      list.map((g) => `<a class="search-result" href="${gameHref(g)}">
        <img src="${esc(g.thumbnail)}" alt="" width="56" height="56" loading="lazy" data-fallback>
        <span><strong>${esc(g.title)}</strong>${g.titleMm ? ` <small>${esc(g.titleMm)}</small>` : ""}
        <small class="search-result-meta">${esc(g.categoryLabel)} · ${esc(STATUS_LABELS[g.status] || g.status)}</small></span></a>`).join("") : "";
    results.innerHTML = group("🎮 Mini Games", hits.filter((g) => g.collection === "mini")) +
      group("⭐ Zori Originals", hits.filter((g) => g.collection === "original"));
  };
  const openSearch = () => {
    if (typeof dialog.showModal === "function") { if (!dialog.open) dialog.showModal(); }
    else dialog.setAttribute("open", "");
    renderResults(); input.focus(); input.select();
  };
  document.querySelectorAll("[data-open-search]").forEach((b) =>
    b.addEventListener("click", (e) => { e.preventDefault(); openSearch(); }));
  const closeBtn = document.getElementById("search-close");
  if (closeBtn) closeBtn.addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (e) => { if (e.target === dialog) dialog.close(); });
  input.addEventListener("input", renderResults);
  input.addEventListener("keydown", (e) => {
    const links = [...results.querySelectorAll(".search-result")];
    if (e.key === "Escape") { dialog.close(); return; }
    if (!links.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      activeIdx = e.key === "ArrowDown"
        ? Math.min(activeIdx + 1, links.length - 1) : Math.max(activeIdx - 1, 0);
      links.forEach((l, i) => l.classList.toggle("is-active", i === activeIdx));
      links[activeIdx].scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter") {
      e.preventDefault();
      (links[activeIdx] || links[0]).click();
    }
  });
  if (new URLSearchParams(location.search).get("focus") === "search") openSearch();
}

document.addEventListener('DOMContentLoaded', initFooterScene, { once: true });

// A low-resolution twilight landscape shared by the portal and player.
function initFooterScene() {
  const footer = document.querySelector(".site-footer");
  if (!footer) return;
  const scene = document.createElement("div");
  scene.className = "footer-scene";
  scene.innerHTML = '<canvas aria-hidden="true"></canvas><button type="button"></button>';
  const canvas = scene.firstChild, button = scene.lastChild;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  footer.prepend(scene);
  const sky = document.createElement("canvas");
  const bg = sky.getContext("2d");
  const sprites = [
    ["....o.o","...ooooo","..oyyyyyo","..oyyykyo","ooyyyyyyrr","oyyyyyyyo",".oywwyyo","..ooooo"],
    [".....oo.oo",".....owoowo",".....opopwo",".....owwwwo","....owwwwkwo","..ooowwwwppo","oowwwwwwwwo","owwwwwwwwo",".owwwwwwo","..oooooo"],
    [".........o...o","........oro.oro","........orrrrro","wwrr....orrrkro","wwwrr..orrrrrwwk",".wrrrroorrrwwwo","..orrrrrrrwwwo","...orrrrrrwwo","....oorrrroo"]
  ];
  const colors = {o:"#24173f",w:"#fff6e4",p:"#ff99ad",r:"#ff853b",y:"#ffda48",k:"#211432"};
  let width, time = 0, last = 0, frame, visible = false;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduce.matches;
  function resize() {
    width = canvas.width = sky.width = Math.ceil(scene.clientWidth / 3);
    canvas.height = sky.height = 56;
    const gradient = bg.createLinearGradient(0,0,0,46);
    ["#342264","#6946ab","#bc72ce","#ffb194"].forEach((color,i)=>gradient.addColorStop(i/3,color));
    bg.fillStyle = gradient;
    bg.fillRect(0,0,width,56);
    let seed = 79;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i=0;i<width/4;i++) {
      const x=Math.floor(random()*width), y=Math.floor(random()*29);
      bg.fillStyle = i%3 ? "#dec9ff" : "#ffe19a";
      bg.fillRect(x,y,1,1);
      if (!(i%9)) { bg.fillRect(x-1,y,3,1); bg.fillRect(x,y-1,1,3); }
    }
    const moon = Math.round(width*.72);
    for(let y=-7;y<=7;y++) {
      const radius=Math.round(Math.sqrt(55-y*y));
      bg.fillStyle = "#ffe6a5";
      bg.fillRect(moon-radius,17+y,2*radius,1);
    }
    ["#9861bb","#67469d","#49317b"].forEach((color,i)=>{
      bg.fillStyle=color;
      for(let x=0;x<width;x+=2) {
        const y=Math.round(32+i*6+5*Math.sin(x*.051+i*3)+3*Math.sin(x*.115+i));
        bg.fillRect(x,y,2,56-y);
      }
    });
    bg.fillStyle="#30205c";
    for(let x=0;x<width;x+=Math.floor(4+random()*13)) {
      const h=Math.floor(6+random()*15);
      bg.fillRect(x,49-h,2,h);
      for(let j=0;j<h-3;j+=2) {
        const r=Math.floor(j*.32)+1;
        bg.fillRect(x-r,49-h+j,2*r+2,2);
      }
    }
    bg.fillStyle="#20163f"; bg.fillRect(0,49,width,7);
    bg.fillStyle="#ac89fb"; bg.fillRect(0,49,width,1);
    for(let x=0;x<width;x+=3) {
      bg.fillStyle=random()>.5?"#7352aa":"#483374";
      bg.fillRect(x,50,3,Math.ceil(random()*3));
    }
    draw();
  }
  function draw() {
    ctx.drawImage(sky,0,0);
    const lead=Math.floor((width/2+24+time*.029)%(width+80))-1;
    sprites.forEach((rows,i)=>{
      const x=lead-i*22, phase=time/85+i*1.7;
      const hop=Math.round(Math.max(0,Math.sin(phase))*(i===1?5:3));
      const y=48-rows.length-hop;
      rows.forEach((row,j)=>{
        for(let n=0;n<row.length;n++) if(row[n]!==".") {
          ctx.fillStyle=colors[row[n]];
          ctx.fillRect(x+n,y+j,1,1);
        }
      });
      ctx.fillStyle=i===0?colors.r:colors.w;
      const stride=Math.round(Math.cos(phase)*2);
      ctx.fillRect(x+rows.at(-1).indexOf("o")+1-stride,y+rows.length,2,1);
      ctx.fillRect(x+rows.at(-1).length-2+stride,y+rows.length,2,1);
    });
  }
  function tick(now) {
    if (!last || now-last>=40) {
      if (last) time+=Math.min(now-last,100);
      last=now;
      draw();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    last=0;
    button.textContent=paused?"▶":"Ⅱ";
    button.setAttribute("aria-label",(paused?"Play":"Pause")+" footer animation");
    if (visible && !paused && !document.hidden) frame=requestAnimationFrame(tick);
  }
  button.onclick=()=>{paused=!paused;sync();};
  reduce.addEventListener("change",()=>{paused=reduce.matches;sync();});
  document.addEventListener("visibilitychange",sync);
  resize();
  sync();
  new ResizeObserver(resize).observe(scene);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(scene);
}

/* --- app.js --- */
/* Zori Games — home showcase, Mini Games catalog, Zori Originals,
   original detail, feedback, favorites/recent and static pages. */

const page = document.body.dataset.page;
let data = { games: [], categories: [], settings: null };
const byId = (id) => data.games.find((g) => g.id === id);
const byIds = (ids) => ids.map(byId).filter((g) => g && isVisible(g));
const miniGames = () => data.games.filter((g) => g.collection === "mini" && isVisible(g));
const originalGames = () => data.games.filter((g) => g.collection === "original" && isVisible(g));

function errorState(container, retry) {
  container.innerHTML = stateBox("assets/images/game-unavailable.svg", "Could not load games",
    "Please check your connection and try again.",
    `<p><button type="button" class="btn" id="retry-btn">Retry</button></p>`);
  const btn = $("retry-btn");
  if (btn) btn.addEventListener("click", retry);
}

async function loadOrError(container, retry) {
  try { data = await loadSiteData(); }
  catch { if (container) { container.className = ""; errorState(container, retry); } return false; }
  applySettings(data.settings);
  initShell(data);
  return true;
}

/* ---------- Home showcase ---------- */
function featuredCard(game) {
  const avail = availability(game);
  return `<article class="featured-card">
    <div class="featured-media"><img src="${esc(game.banner)}" alt="${esc(game.title)} banner"
      width="1600" height="700" fetchpriority="high" decoding="async" data-fallback></div>
    <div class="featured-body">
      <div class="game-card-meta">${badgesHtml(game)}</div>
      <h3>${esc(game.title)}</h3>
      ${game.titleMm ? `<p class="game-card-title-mm">${esc(game.titleMm)}</p>` : ""}
      <p class="desc">${esc(game.description)}</p>
      <div class="featured-actions">
        <a class="btn" href="${gameHref(game)}">${avail.playable ? "▶ " : ""}${esc(avail.label)}</a>
        ${favButton(game)}
      </div>
    </div></article>`;
}

async function initHome() {
  // Old catalog links (index.html#all-section / ?q=) go to Mini Games.
  const params = new URLSearchParams(location.search);
  if (location.hash === "#all-section" || location.hash === "#categories" || params.has("q") || params.has("category")) {
    location.replace("mini-games.html" + (params.toString() ? `?${params}` : ""));
    return;
  }
  $("featured").innerHTML = loadingBox();
  if (!await loadOrError($("featured"), initHome)) return;
  const featured = data.games.find((g) => g.featured && isVisible(g)) || null;
  if (featured) $("featured").innerHTML = featuredCard(featured);
  else $("featured-section").hidden = true;

  const recent = byIds(getRecent().map((e) => e.id)).slice(0, 6);
  if (recent.length && data.settings.features.recentlyPlayed !== false) {
    $("continue-section").hidden = false;
    renderGrid($("continue-games"), recent);
  }
  const released = data.games
    .filter((g) => isVisible(g) && g.releaseDate && !Number.isNaN(Date.parse(g.releaseDate)) &&
      ["published", "released", "early-access"].includes(g.status) && g !== featured)
    .sort((a, b) => Date.parse(b.releaseDate) - Date.parse(a.releaseDate)).slice(0, 6);
  if (released.length) {
    $("new-section").hidden = false;
    renderGrid($("new-games"), released);
  }
  const upcoming = data.games.filter((g) => isVisible(g) &&
    ["coming-soon", "in-development"].includes(g.status) && g !== featured && !g.spotlight);
  if (upcoming.length) {
    $("coming-section").hidden = false;
    renderGrid($("coming-games"), upcoming);
  }
  const spot = data.games.find((g) => g.spotlight && g.collection === "original" && isVisible(g)) ||
    originalGames()[0] || null;
  if (spot) {
    $("spotlight-section").hidden = false;
    $("spotlight").innerHTML = `<article class="spotlight-card">
      <img src="${esc(spot.banner)}" alt="${esc(spot.title)} artwork" width="1600" height="700" loading="lazy" data-fallback>
      <div class="spotlight-body">
        <span class="badge badge-coming-soon">${esc(STATUS_LABELS[spot.status] || spot.status)}</span>
        <h3>${esc(spot.title)}</h3>
        ${spot.titleMm ? `<p class="game-card-title-mm">${esc(spot.titleMm)}</p>` : ""}
        <p>${esc(spot.description)}</p>
        <div class="featured-actions">
          <a class="btn" href="${gameHref(spot)}">Explore Game</a>${favButton(spot)}
        </div>
      </div></article>`;
  }
  initDelegation(null);
}

/* ---------- Mini Games catalog ---------- */
function comingSoonCard() {
  return `<aside class="coming-card">
    <svg class="mystery-box" viewBox="0 0 128 100" aria-hidden="true">
      <path fill="#ffbe0b" d="M14 17h5v6h6v5h-6v6h-5v-6H8v-5h6zm96 42h4v5h5v4h-5v5h-4v-5h-5v-4h5z"/>
      <path fill="#9989ff" d="M105 10h7v7h-7zM12 72h6v6h-6z"/>
      <rect x="30" y="16" width="68" height="72" rx="14" fill="#4836ad"/>
      <rect x="30" y="11" width="68" height="70" rx="14" fill="#7967ed" stroke="#4836ad" stroke-width="4"/>
      <path d="M38 34v-8q0-7 7-7h9" fill="none" stroke="#b8afff" stroke-width="4" stroke-linecap="round"/>
      <path fill="white" d="M50 32h6v-5h17v5h6v13h-6v5h-5v6h-9V45h6v-5h5v-5H59v5h-9zm9 29h9v9h-9z"/>
    </svg>
    <h2>Coming Soon</h2>
  </aside>`;
}

async function initMini() {
  const grid = $("mini-games");
  grid.innerHTML = loadingBox();
  if (!await loadOrError(grid, initMini)) return;
  const params = new URLSearchParams(location.search);
  const state = { q: params.get("q") || "", category: params.get("category") || "all",
    sort: params.get("sort") || "latest" };
  const sortSel = $("mini-sort"); sortSel.value = state.sort;
  const catalog = miniGames();
  $("mini-toolbar").hidden = catalog.length < 2;
  const used = new Set(catalog.map((g) => g.category));
  const cats = [{ id: "all", label: "All" }, ...data.categories.filter((c) => used.has(c.id))];
  if (!cats.some((c) => c.id === state.category)) state.category = "all";
  const chips = $("category-chips");
  const syncUrl = () => {
    const p = new URLSearchParams();
    if (state.q) p.set("q", state.q);
    if (state.category !== "all") p.set("category", state.category);
    if (state.sort !== "latest") p.set("sort", state.sort);
    history.replaceState(null, "", "mini-games.html" + (p.toString() ? `?${p}` : ""));
  };
  const render = () => {
    chips.innerHTML = cats.map((c) =>
      `<button type="button" class="chip" data-category="${esc(c.id)}"
        aria-pressed="${c.id === state.category}">${esc(c.label)}</button>`).join("");
    let list = filterGames(catalog, state.q, state.category);
    const date = (g) => Date.parse(g.releaseDate || g.updatedAt || "") || 0;
    if (state.sort === "latest") list.sort((a, b) => date(b) - date(a));
    else if (state.sort === "oldest") list.sort((a, b) => date(a) - date(b));
    else if (state.sort === "az") list.sort((a, b) => a.title.localeCompare(b.title));
    else if (state.sort === "za") list.sort((a, b) => b.title.localeCompare(a.title));
    if (!list.length) {
      grid.className = "";
      grid.innerHTML = stateBox("assets/images/no-results.svg", "No mini games found",
        "Try a different search or category. ရှာမတွေ့ပါ။",
        '<a class="btn" href="mini-games.html">Show all mini games</a>');
      return;
    }
    grid.className = "game-grid";
    grid.innerHTML = list.map(game => cardHtml({ ...game, thumbnail: game.banner })).join("");
    if (!state.q && state.category === "all") {
      grid.insertAdjacentHTML("beforeend", comingSoonCard());
    }
  };
  chips.addEventListener("click", (e) => {
    const chip = e.target.closest("[data-category]");
    if (!chip) return;
    state.category = chip.getAttribute("data-category"); syncUrl(); render();
  });
  sortSel.addEventListener("change", () => { state.sort = sortSel.value; syncUrl(); render(); });
  render();
  initDelegation(null);
}

/* ---------- Zori Originals ---------- */
function originalCard(game) {
  return `<article class="original-card">
    <a href="${gameHref(game)}" aria-label="${esc(game.title)} details">
      <img src="${esc(game.banner)}" alt="${esc(game.title)} artwork" width="1600" height="700" loading="lazy" data-fallback>
    </a>
    <div class="original-body">
      <div class="game-card-meta">
        <span class="badge badge-coming-soon">${esc(STATUS_LABELS[game.status] || game.status)}</span>
        ${game.genre ? `<span class="badge badge-category">${esc(game.genre)}</span>` : ""}
        ${(game.platforms || []).map((p) => `<span class="badge badge-category">${esc(p)}</span>`).join("")}
      </div>
      <h2>${esc(game.title)}</h2>
      ${game.titleMm ? `<p class="game-card-title-mm">${esc(game.titleMm)}</p>` : ""}
      <p>${esc(game.description)}</p>
      <div class="featured-actions">
        <a class="btn" href="${gameHref(game)}">Explore Game</a>${favButton(game)}
      </div>
    </div></article>`;
}

async function initOriginals() {
  const wrap = $("originals-list");
  wrap.innerHTML = loadingBox();
  if (!await loadOrError(wrap, initOriginals)) return;
  const list = originalGames();
  wrap.innerHTML = list.length ? list.map(originalCard).join("") + comingSoonCard()
    : comingSoonCard();
  initDelegation(null);
}

async function initOriginalDetail() {
  const root = $("original-root");
  root.innerHTML = loadingBox("Loading game…");
  if (!await loadOrError(root, initOriginalDetail)) return;
  const id = new URLSearchParams(location.search).get("game");
  const game = id && /^[a-z0-9][a-z0-9-]*$/.test(id) ? byId(id) : null;
  if (!game || game.collection !== "original") {
    root.innerHTML = stateBox("assets/images/game-unavailable.svg", "Game not found",
      "This Zori Original could not be found.",
      `<p><a class="back-link" href="originals.html" aria-label="Back to Zori Originals">Zori Originals</a></p>`);
    return;
  }
  document.title = `${game.title} — Zori Originals`;
  const section = (title, body) => body ? `<section class="section"><h2>${title}</h2>${body}</section>` : "";
  const paras = (v) => Array.isArray(v) ? v.map((s) => `<p>${esc(s)}</p>`).join("")
    : (v ? `<p>${esc(v)}</p>` : "");
  root.innerHTML = `
    <a class="back-link" href="originals.html" aria-label="Back to Zori Originals">Zori Originals</a>
    <article class="original-hero">
      <img src="${esc(game.banner)}" alt="${esc(game.title)} artwork" width="1600" height="700" data-fallback>
      <div class="original-body">
        <div class="game-card-meta">
          <span class="badge badge-coming-soon">${esc(STATUS_LABELS[game.status] || game.status)}</span>
          ${game.genre ? `<span class="badge badge-category">${esc(game.genre)}</span>` : ""}
          ${(game.platforms || []).map((p) => `<span class="badge badge-category">${esc(p)}</span>`).join("")}
        </div>
        <h1>${esc(game.title)}</h1>
        ${game.titleMm ? `<p class="game-card-title-mm">${esc(game.titleMm)}</p>` : ""}
        <p>${esc(game.description)}</p>
        <div class="featured-actions">${favButton(game)}</div>
      </div>
    </article>
    ${section("Overview", paras(game.overview || game.description))}
    ${section("Story", paras(game.story))}
    ${section("Characters", game.characters.length ?
      `<div class="game-grid">${game.characters.map((ch) => `<article class="game-card"><div class="game-card-body">
        <h3>${esc(ch.name || "")}</h3><p>${esc(ch.description || "")}</p></div></article>`).join("")}</div>` : "")}
    ${section("Gameplay Features", game.features.length ?
      `<ul>${game.features.map((f) => `<li>${esc(f)}</li>`).join("")}</ul>` : "")}
    ${section("Screenshots", game.screenshots.length ?
      `<div class="gallery">${game.screenshots.map((s) =>
        `<img src="${esc(s)}" alt="${esc(game.title)} screenshot" loading="lazy" data-fallback>`).join("")}</div>` : "")}
    ${section("Trailer", game.trailer ?
      `<p><a class="btn" href="${esc(game.trailer)}" target="_blank" rel="noopener noreferrer">Watch Trailer ↗</a></p>` : "")}
    ${section("Development Updates", game.updates.length ?
      game.updates.map((u) => `<article><h3>${esc(u.title || "")}</h3>
        ${u.date ? `<p><small>${esc(u.date)}</small></p>` : ""}<p>${esc(u.body || "")}</p></article>`).join("") : "")}
    ${section("Release Information", paras(game.releaseInfo))}
    ${section("Download / Play", game.downloadLinks.length ?
      `<p>${game.downloadLinks.map((d) =>
        `<a class="btn" href="${esc(d.url)}" target="_blank" rel="noopener noreferrer">${esc(d.label || "Download")} ↗</a>`).join(" ")}</p>` : "")}`;
  initDelegation(null);
}

/* ---------- Feedback ---------- */
async function initFeedback() {
  if (!await loadOrError(null, initFeedback)) return;
  const form = $("feedback-form");
  const select = $("fb-game");
  data.games.filter(isVisible).forEach((g) => {
    const opt = document.createElement("option");
    opt.value = g.id; opt.textContent = g.title; select.appendChild(opt);
  });
  const msg = $("fb-message"), counter = $("fb-counter"), status = $("fb-status");
  const updateCounter = () => { counter.textContent = `${msg.value.length} / 2000`; };
  msg.addEventListener("input", updateCounter); updateCounter();
  const cfg = (data.settings && data.settings.feedback) || {};
  const configured = cfg.googleFormUrl || cfg.email || cfg.endpoint;
  if (!configured) {
    status.innerHTML = `<p class="form-note" role="note">Feedback submission is currently
      unavailable — no destination is configured yet. Your message will not be sent or saved.
      Please check back soon. 🙏</p>`;
  }
  let submitting = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (submitting) return;
    const type = $("fb-type").value;
    const message = msg.value.trim();
    const email = $("fb-email").value.trim();
    const errors = [];
    if (!type) errors.push("Please choose a feedback type.");
    if (message.length < 5) errors.push("Please write a message (at least 5 characters).");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push("That email address looks invalid.");
    if (errors.length) {
      status.innerHTML = `<p class="form-error" role="alert">${errors.map(esc).join("<br>")}</p>`;
      return;
    }
    if (!configured) {
      status.innerHTML = `<p class="form-error" role="alert">Feedback submission is currently
        unavailable, so your message was not sent. Please copy it and try again later.</p>`;
      return;
    }
    const payload = { name: $("fb-name").value.trim(), email, type,
      game: select.value || null, message };
    submitting = true;
    const btn = $("fb-submit"); btn.disabled = true; btn.textContent = "Sending…";
    try {
      if (cfg.endpoint) {
        const res = await fetch(cfg.endpoint, { method: "POST",
          headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
        if (!res.ok) throw new Error(String(res.status));
        status.innerHTML = `<p class="form-ok" role="status">Thank you! Your feedback was sent. 💜</p>`;
        form.reset(); updateCounter();
      } else if (cfg.googleFormUrl) {
        window.open(cfg.googleFormUrl, "_blank", "noopener,noreferrer");
        status.innerHTML = `<p class="form-ok" role="status">Opened the feedback form in a new tab.</p>`;
      } else {
        const subject = encodeURIComponent(`[${type}] Zori Games feedback`);
        const body = encodeURIComponent(`${message}\n\nGame: ${payload.game || "-"}\nName: ${payload.name || "-"}`);
        location.href = `mailto:${cfg.email}?subject=${subject}&body=${body}`;
        status.innerHTML = `<p class="form-ok" role="status">Opened your email app to send the feedback.</p>`;
      }
    } catch {
      status.innerHTML = `<p class="form-error" role="alert">Sending failed. Please try again later.</p>`;
    } finally {
      submitting = false; btn.disabled = false; btn.textContent = "Submit Feedback";
    }
  });
  initDelegation(null);
}

/* ---------- Favorites / Recent ---------- */
async function initList() {
  const grid = $("list-games");
  grid.innerHTML = loadingBox();
  if (!await loadOrError(grid, initList)) return;
  const render = () => {
    let games; let empty;
    if (page === "favorites") {
      games = byIds(getFavorites());
      empty = stateBox("assets/images/empty-favorites.svg", "No favorites yet",
        "Tap the heart on any game to save it here. အကြိုက်ဆုံး ဂိမ်းတွေ ဒီမှာသိမ်းထားနိုင်ပါတယ်။",
        `<p><a class="btn" href="mini-games.html">Browse Mini Games</a></p>`);
    } else {
      const entries = getRecent().filter((e) => byId(e.id));
      games = entries.map((e) => byId(e.id));
      empty = stateBox("assets/images/empty-history.svg", "Nothing played yet",
        "Games you play will appear here so you can jump back in.",
        `<p><a class="btn" href="mini-games.html">Browse Mini Games</a></p>`);
      const last = entries[0];
      const note = $("recent-note");
      if (note && last && last.playedAt) note.textContent = `Last played: ${formatDate(last.playedAt)}`;
      const clearBtn = $("clear-history");
      if (clearBtn) clearBtn.hidden = games.length === 0;
    }
    if (!games.length) { grid.className = ""; grid.innerHTML = empty; return; }
    grid.className = "game-grid";
    renderGrid(grid, games);
  };
  render();
  initDelegation(page === "favorites" ? render : null);
  const clearBtn = $("clear-history");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      const dialog = $("confirm-dialog");
      if (dialog && typeof dialog.showModal === "function") dialog.showModal();
      else if (window.confirm("Clear your recently played history?")) { clearRecent(); render(); toast("History cleared"); }
    });
    const yes = $("confirm-yes");
    if (yes) yes.addEventListener("click", () => {
      clearRecent(); $("confirm-dialog").close(); render(); toast("History cleared");
    });
    const no = $("confirm-no");
    if (no) no.addEventListener("click", () => $("confirm-dialog").close());
  }
}

async function initStatic() {
  await loadOrError(null, initStatic);
  initDelegation(null);
}

document.addEventListener("DOMContentLoaded", () => {
  trackPageView();
  if (page === "home") initHome();
  else if (page === "mini") initMini();
  else if (page === "originals") initOriginals();
  else if (page === "original") initOriginalDetail();
  else if (page === "feedback") initFeedback();
  else if (page === "favorites" || page === "recent") initList();
  else initStatic();
});

})();