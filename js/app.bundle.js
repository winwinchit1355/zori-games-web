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

/* --- games.js --- */
/* Zori Games — catalog/settings/categories loading + validation. */

const STATUSES = ["coming-soon", "testing", "published", "maintenance"];
const LAUNCH_MODES = ["external", "embedded", "self-hosted"];
const ORIENTATIONS = ["portrait", "landscape", "responsive"];
const ASPECT_RATIOS = ["9:16", "16:9", "4:3", "1:1"];
const STATUS_LABELS = {
  "coming-soon": "Coming Soon", "testing": "Testing",
  "published": "Play Now", "maintenance": "Maintenance"
};
const DEFAULT_SETTINGS = {
  siteName: "Zori Games", studioName: "Zori Studio", tagline: "Small Games. Big Fun.",
  defaultLanguage: "en",
  socialLinks: { facebook: null, tiktok: null, youtube: null },
  features: { favorites: true, recentlyPlayed: true, search: true, categories: true, sharing: true, darkMode: false }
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
  return {
    ...game,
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

const isPlayable = (game) =>
  (game.status === "published" || game.status === "testing") && !!game.gameUrl && isSafeUrl(game.gameUrl);

function availability(game) {
  if (game.status === "maintenance") return { label: "Temporarily Unavailable", playable: false };
  if (game.status === "coming-soon") return { label: "Coming Soon", playable: false };
  if (!game.gameUrl) return { label: "Not available yet", playable: false };
  return { label: game.status === "testing" ? "Play Test Version" : "Play Now", playable: true };
}


/* Embedded fallback so the portal also works opened as file:// (fetch blocked). */
const FALLBACK_GAMES = [
  {
    "id": "mango-catcher",
    "title": "Mango Catcher",
    "titleMm": "သရက်သီးဖမ်းမယ်",
    "description": "Catch falling mangoes, avoid rotten fruit and beat your best score.",
    "descriptionMm": "ကျလာတဲ့ သရက်သီးတွေကို ခြင်းနဲ့ဖမ်းပါ။ ပုပ်နေတဲ့အသီးကိုတော့ ရှောင်ပါ။",
    "category": "casual",
    "tags": [
      "mango",
      "catch",
      "fruit",
      "arcade",
      "myanmar",
      "သရက်သီး"
    ],
    "thumbnail": "assets/thumbnails/mango-catcher.png",
    "banner": "assets/banners/mango-catcher.png",
    "orientation": "portrait",
    "aspectRatio": "9:16",
    "featured": true,
    "status": "coming-soon",
    "launchMode": "external",
    "gameUrl": null,
    "version": "0.1.0",
    "releaseDate": null,
    "updatedAt": null,
    "engine": "Unity",
    "platforms": [
      "web"
    ],
    "controls": {
      "desktop": "Use A/D, arrow keys or mouse drag.",
      "mobile": "Drag your finger left and right."
    },
    "instructions": [
      "Catch ripe and green mangoes.",
      "Avoid rotten mangoes.",
      "Collect golden mangoes for bonus points.",
      "Collect hearts to restore lives.",
      "Collect clocks to slow falling items."
    ],
    "collection": "mini"
  },
  {
    "id": "thaton-valley",
    "title": "Thaton Valley",
    "titleMm": "သထုံချိုင့်ဝှမ်း",
    "description": "A cozy farming and life-sim adventure set in Thaton, Mon State. Grow crops, cook Myanmar dishes and rebuild your family farm.",
    "category": "simulation",
    "collection": "originals",
    "tags": [
      "farming",
      "life-sim",
      "myanmar",
      "thaton",
      "adventure"
    ],
    "thumbnail": "assets/thumbnails/mango-catcher.png",
    "banner": "assets/banners/mango-catcher.png",
    "orientation": "portrait",
    "aspectRatio": "9:16",
    "featured": false,
    "status": "coming-soon",
    "launchMode": "external",
    "gameUrl": null,
    "version": "0.1.0",
    "releaseDate": null,
    "updatedAt": null,
    "engine": "Unity",
    "platforms": [
      "android",
      "ios"
    ],
    "controls": {
      "desktop": "Touch or mouse.",
      "mobile": "Touch controls."
    },
    "instructions": [
      "Inherit your family farm in Paw Daw Mu village.",
      "Grow crops, cook, fish and repay your debt."
    ]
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
    features: { ...DEFAULT_SETTINGS.features, ...((settingsRaw || {}).features || {}) }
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
  const href = `play.html?game=${encodeURIComponent(game.id)}`;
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

/* --- app.js --- */
/* Zori Games — home, favorites and recently-played pages (body[data-page]). */

const page = document.body.dataset.page;
let data = { games: [], categories: [], settings: null };
const byId = (id) => data.games.find((g) => g.id === id);
const byIds = (ids) => ids.map(byId).filter(Boolean);

function errorState(container, retry) {
  container.innerHTML = stateBox("assets/images/game-unavailable.svg", "Could not load games",
    "Please check your connection and try again.",
    `<p><button type="button" class="btn" id="retry-btn">Retry</button></p>`);
  const btn = $("retry-btn");
  if (btn) btn.addEventListener("click", retry);
}

/* ---------- Home ---------- */
const state = { query: "", category: "all", collection: "all" };

function renderFeatured() {
  const section = $("featured-section");
  const game = data.games.find((g) => g.featured && state.collection === "all" || (g.collection || "mini") === state.collection);
  if (!game) { section.hidden = true; return; }
  section.hidden = false;
  const avail = availability(game);
  const href = `play.html?game=${encodeURIComponent(game.id)}`;
  $("featured").innerHTML = `<article class="featured-card">
    <div class="featured-media"><img src="${esc(game.banner)}" alt="${esc(game.title)} banner"
      width="1600" height="700" fetchpriority="high" decoding="async" data-fallback></div>
    <div class="featured-body">
      <div class="game-card-meta">${badgesHtml(game)}</div>
      <h3>${esc(game.title)}</h3>
      ${game.titleMm ? `<p class="game-card-title-mm">${esc(game.titleMm)}</p>` : ""}
      <p class="desc">${esc(game.description)}</p>
      <div class="featured-actions">
        <a class="btn${avail.playable ? "" : " btn-ghost"}" href="${href}">${avail.playable ? "▶ Play Now" : esc(avail.label)}</a>
        ${favButton(game)}
      </div>
    </div></article>`;
}

function renderChips() {
  const wrap = $("category-chips");
  if (!wrap) return;
  const used = new Set(data.games.map((g) => g.category));
  const cats = [{ id: "all", label: "All Games" },
    ...data.categories.filter((c) => used.has(c.id))];
  wrap.innerHTML = cats.map((c) =>
    `<button type="button" class="chip" data-category="${esc(c.id)}"
      aria-pressed="${c.id === state.category}">${esc(c.label)}</button>`).join("");
}

function syncUrl() {
  const params = new URLSearchParams();
  if (state.query) params.set("q", state.query);
  if (state.category !== "all") params.set("category", state.category);
  const qs = params.toString();
  history.replaceState(null, "", qs ? `index.html?${qs}` : "index.html");
}

function renderAll() {
  const filtered = filterGames(data.games.filter((g) => state.collection === "all" || (g.collection || "mini") === state.collection), state.query, state.category);
  const filtering = state.query.trim() !== "" || state.category !== "all";
  $("all-heading").textContent = filtering ? "Search Results" : (state.collection === "originals" ? "Zori Originals" : state.collection === "mini" ? "Mini Games" : "All Games");
  const grid = $("all-games");
  if (!filtered.length) {
    grid.className = "";
    grid.innerHTML = filtering
      ? stateBox("assets/images/no-results.svg", "No games found", "Try a different search or category. ရှာမတွေ့ပါ။")
      : stateBox("assets/images/game-unavailable.svg", "No games yet", "New games are on the way. Check back soon!");
    return;
  }
  grid.className = "game-grid";
  renderGrid(grid, filtered);
}

function renderNew() {
  const fresh = data.games
    .filter((g) => daysSince(g.releaseDate) <= 30)
    .sort((a, b) => Date.parse(b.releaseDate) - Date.parse(a.releaseDate));
  const section = $("new-section");
  if (fresh.length < 2) { section.hidden = true; return; }
  section.hidden = false;
  renderGrid($("new-games"), fresh);
}

function renderRecentPreview() {
  const section = $("recent-section");
  const games = byIds(getRecent().map((e) => e.id)).slice(0, 5);
  if (!games.length || data.settings.features.recentlyPlayed === false) { section.hidden = true; return; }
  section.hidden = false;
  renderGrid($("recent-games"), games);
}

async function initHome() {
  const params = new URLSearchParams(location.search);
  state.query = params.get("q") || "";
  state.category = params.get("category") || getPreference("category", "all") || "all";
  const input = $("header-search-input");
  input.value = state.query;
  input.addEventListener("input", () => { state.query = input.value; syncUrl(); renderAll(); });
  if (params.get("focus") === "search") input.focus();
  document.querySelectorAll(".collection-tab").forEach((tab) => tab.addEventListener("click", () => {
    state.collection = tab.dataset.collection;
    document.querySelectorAll(".collection-tab").forEach((t) => {
      t.classList.toggle("is-active", t === tab);
      t.setAttribute("aria-selected", t === tab ? "true" : "false");
    });
    renderFeatured(); renderAll();
  }));
  $("category-chips").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-category]");
    if (!chip) return;
    state.category = chip.getAttribute("data-category");
    setPreference("category", state.category);
    renderChips(); syncUrl(); renderAll();
  });
  $("all-games").innerHTML = loadingBox();
  $("featured").innerHTML = loadingBox();
  try {
    data = await loadSiteData();
  } catch {
    $("featured-section").hidden = true;
    $("all-games").className = "";
    errorState($("all-games"), initHome);
    return;
  }
  applySettings(data.settings);
  if (data.settings.features.categories === false) $("category-chips").hidden = true;
  const validCats = ["all", ...data.categories.map((c) => c.id)];
  if (!validCats.includes(state.category)) state.category = "all";
  renderChips(); renderFeatured(); renderNew(); renderAll(); renderRecentPreview();
  initDelegation(() => renderRecentPreview());
}

/* ---------- Favorites / Recent list pages ---------- */
async function initList() {
  const grid = $("list-games");
  grid.innerHTML = loadingBox();
  try { data = await loadSiteData(); }
  catch { grid.className = ""; errorState(grid, initList); return; }
  applySettings(data.settings);

  const render = () => {
    let games; let empty;
    if (page === "favorites") {
      games = byIds(getFavorites());
      empty = stateBox("assets/images/empty-favorites.svg", "No favorites yet",
        "Tap the heart on any game to save it here. အကြိုက်ဆုံး ဂိမ်းတွေ ဒီမှာသိမ်းထားနိုင်ပါတယ်။",
        `<p><a class="btn" href="index.html">Browse Games</a></p>`);
    } else {
      const entries = getRecent().filter((e) => byId(e.id));
      games = entries.map((e) => byId(e.id));
      empty = stateBox("assets/images/empty-history.svg", "Nothing played yet",
        "Games you play will appear here so you can jump back in.",
        `<p><a class="btn" href="index.html">Browse Games</a></p>`);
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

/* ---------- Static pages (about / privacy) ---------- */
async function initStatic() {
  try { data = await loadSiteData(); applySettings(data.settings); } catch { /* shell defaults stay */ }
  initDelegation(null);
}

document.addEventListener("DOMContentLoaded", () => {
  if (page === "home") initHome();
  else if (page === "favorites" || page === "recent") initList();
  else initStatic();
});

})();