/* Zori Games — home, favorites and recently-played pages (body[data-page]). */
import { $, esc, daysSince, formatDate } from "./utils.js";
import { loadSiteData, availability } from "./games.js";
import { filterGames } from "./search.js";
import { getFavorites } from "./favorites.js";
import { getRecent, clearRecent } from "./history.js";
import { getPreference, setPreference } from "./storage.js";
import { renderGrid, stateBox, loadingBox, favButton, badgesHtml, initDelegation, applySettings, toast } from "./components.js";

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
