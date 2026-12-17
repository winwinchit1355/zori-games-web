/* Zori Games — shared UI: shell (header/footer/bottom nav), cards, states, toast. */
import { esc, FALLBACK_IMG, daysSince } from "./utils.js";
import { isFavorite, toggleFavorite, onFavoritesChange } from "./favorites.js";
import { availability, STATUS_LABELS } from "./games.js";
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
export const renderGrid = (container, games) => { container.innerHTML = games.map(cardHtml).join(""); };

export function stateBox(image, title, message, actionHtml = "") {
  return `<div class="state-box">
    ${image ? `<img src="${esc(image)}" alt="" width="400" height="300" loading="lazy">` : ""}
    <h2>${esc(title)}</h2><p>${esc(message)}</p>${actionHtml}</div>`;
}
export const loadingBox = (message = "Loading games…") =>
  `<div class="state-box" role="status"><div class="spinner" aria-hidden="true"></div><p>${esc(message)}</p></div>`;

/* Image fallback + favorite toggling (delegated, works on every page). */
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
