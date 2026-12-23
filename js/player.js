/* Zori Games — game details / player page (play.html?game=<id>).
   The game never auto-loads: it starts only after an explicit Play tap.
   Optional Unity postMessage integration is validated in handleGameMessage;
   see .agent_docs/game-integration.md for the contract. */
import { $, esc } from "./utils.js";
import { loadSiteData, availability, gameHref, isVisible } from "./games.js";
import { recordPlayed } from "./history.js";
import { recordPlay, recordScore } from "./progress.js";
import { trackPageView, trackGamePlay } from "./analytics.js";
import { shareGame } from "./share.js";
import { avatarSvg, getGuest } from "./guest.js";
import { stateBox, loadingBox, favButton, badgesHtml, renderGrid, initDelegation, applySettings, toast, initShell } from "./components.js";

const GAME_EVENTS = ["GAME_READY", "GAME_STARTED", "GAME_PAUSED", "GAME_RESUMED",
  "GAME_OVER", "SCORE_UPDATED", "HIGH_SCORE_UPDATED", "GAME_EXITED"];
let currentGame = null;
let gameFrame = null;

function showError(title, message) {
  $("play-root").innerHTML =
    stateBox("assets/images/game-unavailable.svg", title, message) +
    `<p style="text-align:center"><a class="back-link" href="mini-games.html" aria-label="Back to Mini Games">Mini Games</a></p>`;
}

/* Origin allow-list for embedded games: same origin, plus any origins the
   catalog entry explicitly lists in allowedOrigins. */
function embedAllowed(game) {
  try {
    const url = new URL(game.gameUrl, window.location.href);
    if (url.origin === window.location.origin) return true;
    const allowed = Array.isArray(game.allowedOrigins) ? game.allowedOrigins : [];
    return allowed.includes(url.origin);
  } catch { return false; }
}

function handleGameMessage(event) {
  if (!currentGame || !gameFrame) return;
  if (event.source !== gameFrame.contentWindow) return;
  let expectedOrigin;
  try { expectedOrigin = new URL(currentGame.gameUrl, window.location.href).origin; }
  catch { return; }
  if (event.origin !== expectedOrigin) return;
  const msg = event.data;
  if (!msg || typeof msg !== "object") return;
  if (msg.gameId !== currentGame.id) return;
  if (msg.type === "ZORI_LEVEL" && expectedOrigin === location.origin) {
    window.ZoriPets?.earn(msg.gameId, msg.level, msg.id);
    return;
  }
  if (!GAME_EVENTS.includes(msg.type)) return;
  if (msg.score !== undefined && (typeof msg.score !== "number" || !Number.isFinite(msg.score) || msg.score < 0)) return;
  if (msg.level !== undefined && typeof msg.level !== "string" && typeof msg.level !== "number") return;
  // Optional integration point: the site stays fully functional without messages.
  document.dispatchEvent(new CustomEvent("zori:game-event", { detail: { type: msg.type, score: msg.score, level: msg.level } }));
  if (msg.type === "GAME_OVER" && typeof msg.score === "number") {
    const entry = recordScore(currentGame.id, msg.score, msg.level);
    toast(entry ? `Game over — score ${Math.floor(msg.score)} · Best ${entry.bestScore}`
      : `Game over — score ${Math.floor(msg.score)}`);
  }
}

function launchExternal(game, stage) {
  const win = window.open(game.gameUrl, "_blank", "noopener,noreferrer");
  if (!win) {
    // Popup blocked: offer an explicit link instead of failing silently.
    stage.querySelector(".stage-overlay").innerHTML =
      `<p>Your browser blocked the new tab.</p>
       <a class="btn btn-mango" href="${esc(game.gameUrl)}" target="_blank" rel="noopener noreferrer">Open Game ↗</a>`;
    toast("Popup blocked — tap Open Game");
    return;
  }
  toast("Game opened in a new tab 🎮");
}

function launchEmbedded(game, stage) {
  if (!embedAllowed(game)) {
    stage.querySelector(".stage-overlay").innerHTML =
      `<p>This game cannot be embedded here.</p>
       <a class="btn btn-mango" href="${esc(game.gameUrl)}" target="_blank" rel="noopener noreferrer">Open Game ↗</a>`;
    return;
  }
  stage.innerHTML = `<div class="stage-loading" id="stage-loading">
      <div class="spinner" aria-hidden="true"></div><p>Loading game…</p></div>
    <iframe id="game-frame" title="${esc(game.title)}" src="${esc(game.gameUrl)}"
      allow="fullscreen; autoplay; gamepad" allowfullscreen
      sandbox="allow-scripts allow-same-origin allow-pointer-lock allow-popups allow-top-navigation-by-user-activation"
      referrerpolicy="strict-origin-when-cross-origin"></iframe>`;
  gameFrame = $("game-frame");
  const loading = $("stage-loading");
  const timeout = setTimeout(() => {
    if (loading) loading.innerHTML =
      `<p>The game is taking a long time to load.</p>
       <a class="btn" href="${esc(game.gameUrl)}" target="_blank" rel="noopener noreferrer">Open Game ↗</a>`;
  }, 20000);
  gameFrame.addEventListener("load", () => { clearTimeout(timeout); if (loading) loading.remove(); });
  gameFrame.addEventListener("error", () => {
    clearTimeout(timeout);
    if (loading) loading.innerHTML =
      `<p>The game could not be loaded.</p>
       <a class="btn" href="${esc(game.gameUrl)}" target="_blank" rel="noopener noreferrer">Open Game ↗</a>`;
  });
}

function launch(game, stage) {
  recordPlayed(game.id); // history records launches, not page visits
  recordPlay(game.id); // guest progress play count
  trackGamePlay(game.id); // admin-only player counting (launch, not page view)
  if (game.launchMode === "external") launchExternal(game, stage);
  else launchEmbedded(game, stage); // embedded + self-hosted
}

function render(game, catalog, settings) {
  currentGame = game;
  document.title = `${game.title} — Zori Games`;
  const meta = document.querySelector('meta[name="description"]');
  if (meta) meta.setAttribute("content", game.description || meta.getAttribute("content"));
  const avail = availability(game);
  const wide = game.orientation !== "portrait";
  const [rw, rh] = game.aspectRatio.split(":").map(Number);

  let overlay;
  if (avail.playable) {
    overlay = `<div class="stage-overlay">
      <p>${game.launchMode === "external" ? "Opens in a new tab ↗" : "Ready to play?"}</p>
      <button type="button" class="btn btn-mango" id="play-btn">▶ ${esc(avail.label)}</button></div>`;
  } else {
    const note = game.status === "maintenance"
      ? "This game is temporarily unavailable. Please check back soon."
      : game.status === "coming-soon"
        ? "Coming soon — we are still growing the mangoes! 🥭"
        : "This game is not available yet.";
    overlay = `<div class="stage-overlay"><p>${esc(note)}</p>
      <button type="button" class="btn" disabled>${esc(avail.label)}</button></div>`;
  }

  const instructions = game.instructions.length
    ? `<section><h2>How to Play</h2><ol>${game.instructions.map((s) => `<li>${esc(s)}</li>`).join("")}</ol></section>` : "";
  const controls = (game.controls.desktop || game.controls.mobile)
    ? `<section><h2>Controls</h2>
       ${game.controls.desktop ? `<p><strong>Desktop:</strong> ${esc(game.controls.desktop)}</p>` : ""}
       ${game.controls.mobile ? `<p><strong>Mobile:</strong> ${esc(game.controls.mobile)}</p>` : ""}</section>` : "";
  const related = catalog.filter((g) => g.id !== game.id && isVisible(g) &&
    (g.category === game.category || g.tags.some((t) => game.tags.includes(t)))).slice(0, 5);

  $("play-root").innerHTML = `
    <a class="back-link" href="mini-games.html" aria-label="Back to Mini Games">Mini Games</a>
    <div class="play-layout${wide ? " is-wide" : ""}">
      <div class="stage-wrap">
        <div class="stage" id="stage" style="aspect-ratio:${rw} / ${rh}">
          <img class="preview" src="${esc(game.banner)}" alt="${esc(game.title)} preview"
            width="1600" height="700" data-fallback>
          ${overlay}
        </div>
        <div class="stage-actions">
          <button type="button" class="btn btn-ghost" id="fullscreen-btn">⛶ Fullscreen</button>
          ${favButton(game)}
          ${settings.features.sharing === false ? "" :
            `<button type="button" class="btn btn-ghost" id="share-btn">↗ Share</button>`}
        </div>
      </div>
      <div class="play-info">
        <h1>${esc(game.title)}</h1>
        ${game.titleMm ? `<p class="title-mm">${esc(game.titleMm)}</p>` : ""}
        <div class="meta-row">${badgesHtml(game)}
          ${game.version ? `<span class="badge badge-category">v${esc(game.version)}</span>` : ""}
        </div>
        <p>${esc(game.description)}</p>
        ${game.descriptionMm ? `<p>${esc(game.descriptionMm)}</p>` : ""}
        ${instructions}${controls}
      </div>
    <section class="rank"><div class="section-head"><h2>🏆 Top 30</h2></div>
      <div id="rank-list"><p>Loading ranks…</p></div></section>
    </div>
    ${related.length ? `<section class="related"><div class="section-head"><h2>Related Games</h2></div>
      <div class="game-grid" id="related-games"></div></section>` : ""}`;

  if (related.length) renderGrid($("related-games"), related);
  loadRank(game);
  const stage = $("stage");
  const playBtn = $("play-btn");
  if (playBtn) playBtn.addEventListener("click", () => launch(game, stage));
  $("fullscreen-btn").addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (stage.requestFullscreen) await stage.requestFullscreen();
      else toast("Fullscreen is not supported in this browser");
    } catch { toast("Fullscreen is not available here"); }
  });
  const shareBtn = $("share-btn");
  if (shareBtn) shareBtn.addEventListener("click", () => shareGame(game));
}

async function init() {
  trackPageView();
  initDelegation(null);
  window.addEventListener("message", handleGameMessage);
  const id = new URLSearchParams(location.search).get("game");
  if (!id || !/^[a-z0-9][a-z0-9-]*$/.test(id)) {
    showError("Game not found", "This game link looks incomplete. Pick a game from the home page.");
    return;
  }
  $("play-root").innerHTML = loadingBox("Loading game…");
  try {
    const site = await loadSiteData(); const { games, settings } = site;
    applySettings(settings); initShell(site);
    const game = games.find((g) => g.id === id);
    if (!game) { showError("Game not found", "We could not find that game. It may have moved."); return; }
    if (game.collection === "original") { location.replace(gameHref(game)); return; }
    render(game, games, settings);
  } catch {
    $("play-root").innerHTML = stateBox("assets/images/game-unavailable.svg",
      "Could not load the game", "Please check your connection and try again.",
      `<p><button type="button" class="btn" onclick="location.reload()">Retry</button></p>`);
  }
}

document.addEventListener("DOMContentLoaded", init);

async function loadRank(game){
  const box=$("rank-list"); if(!box) return;
  try{
    const r=await fetch(`/api/scores?game=${encodeURIComponent(game.id)}`);
    if(!r.ok) throw 0;
    const d=await r.json(); const scores=d.scores||[];
    if(!scores.length){box.innerHTML="<p>No scores yet — be the first on the board! 🏆</p>";return;}
    const me=getGuest();
    box.innerHTML="<ol class=\"rank-rows\">"+scores.map(s=>
      `<li class="${me&&s.name===me.name?"is-me":""}"><span class="rank-no">${s.rank===1?"🥇👑":s.rank===2?"🥈👑":s.rank===3?"🥉👑":s.rank}</span><span class="rank-avatar">${avatarSvg(s.avatarSeed)}</span><span class="rank-name">${esc(s.name)}</span><strong>${Number(s.score).toLocaleString()}</strong></li>`).join("")+"</ol>";
  }catch{box.innerHTML="<p>Rank is unavailable right now.</p>";}
}
