/* Zori Games — shared UI: shell (header/footer/bottom nav), cards, states, toast. */
import { esc, FALLBACK_IMG, daysSince } from "./utils.js";
import { isFavorite, toggleFavorite, onFavoritesChange, getFavorites } from "./favorites.js";
import { availability, STATUS_LABELS, gameHref } from "./games.js";
import { matchesQuery } from "./search.js";
import { isSafeUrl } from "./utils.js";

let toastTimer = null;
export function toast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
}

export const heartSvg = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21C5 15.5 2.5 11.8 2.5 8.3 2.5 5.4 4.7 3.5 7.3 3.5c1.9 0 3.6 1 4.7 2.7 1.1-1.7 2.8-2.7 4.7-2.7 2.6 0 4.8 1.9 4.8 4.8 0 3.5-2.5 7.2-9.5 12.7Z"/></svg>`;
export function favButton(game) {
  const fav = isFavorite(game.id);
  return `<button type="button" class="fav-btn${fav ? " is-fav" : ""}" data-fav="${esc(game.id)}"
    aria-pressed="${fav}" aria-label="${fav ? "Remove" : "Add"} ${esc(game.title)} ${fav ? "from" : "to"} favorites">${heartSvg}</button>`;
}

export function badgesHtml(game) {
  const out = [`<span class="badge badge-category">${esc(game.categoryLabel)}</span>`];
  if (game.featured) out.push(`<span class="badge badge-featured">★ Featured</span>`);
  if (game.status !== "published") out.push(`<span class="badge badge-${esc(game.status)}">${esc(STATUS_LABELS[game.status])}</span>`);
  if (daysSince(game.releaseDate) <= 30) out.push(`<span class="badge badge-new">New</span>`);
  else if (game.updatedAt && game.releaseDate && game.updatedAt > game.releaseDate && daysSince(game.updatedAt) <= 30)
    out.push(`<span class="badge badge-updated">Updated</span>`);
  return out.join("");
}

export function cardHtml(game) {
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
export const renderGrid = (container, games) => { container.innerHTML = games.map(cardHtml).join(""); };

export function stateBox(image, title, message, actionHtml = "") {
  return `<div class="state-box">
    ${image ? `<img src="${esc(image)}" alt="" width="400" height="300" loading="lazy">` : ""}
    <h2>${esc(title)}</h2><p>${esc(message)}</p>${actionHtml}</div>`;
}
export const loadingBox = (message = "Loading games…") =>
  `<div class="state-box" role="status"><div class="spinner" aria-hidden="true"></div><p>${esc(message)}</p></div>`;

/* Image fallback + favorite toggling (delegated, works on every page). */
export function updateFavCount() {
  const n = getFavorites().length;
  document.querySelectorAll("[data-fav-count]").forEach((el) => {
    el.textContent = n ? String(n) : ""; el.hidden = n === 0;
  });
}
let delegated = false;
export function initDelegation(onFavChange) {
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
export function applySettings(settings) {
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
export function initShell(data) {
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
    const hits = (data ? data.games : []).filter((g) => matchesQuery(g, q));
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
