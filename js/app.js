/* Zori Games — home showcase, Mini Games catalog, Zori Originals,
   original detail, feedback, favorites/recent and static pages. */
import { $, esc, formatDate } from "./utils.js";
import { loadSiteData, availability, gameHref, STATUS_LABELS, isVisible } from "./games.js";
import { filterGames } from "./search.js";
import { getFavorites } from "./favorites.js";
import { trackPageView } from "./analytics.js";
import { getRecent, clearRecent } from "./history.js";
import { cardHtml, renderGrid, stateBox, loadingBox, favButton, badgesHtml,
  initDelegation, applySettings, toast, initShell } from "./components.js";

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
