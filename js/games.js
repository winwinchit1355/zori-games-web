/* Zori Games — catalog loading, validation and card rendering. */
(function () {
  "use strict";

  var STATUSES = ["coming-soon", "testing", "published", "maintenance"];
  var LAUNCH_MODES = ["external", "embedded", "self-hosted"];
  var STATUS_LABELS = {
    "coming-soon": "Coming Soon",
    "testing": "Testing",
    "published": "Play Now",
    "maintenance": "Maintenance"
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function isSafeUrl(url) {
    if (typeof url !== "string" || !url) return false;
    if (/^(javascript|data|vbscript):/i.test(url.trim())) return false;
    // Relative paths (self-hosted builds) are allowed.
    if (!/^[a-z][a-z0-9+.-]*:/i.test(url)) return true;
    try {
      var parsed = new URL(url);
      return parsed.protocol === "https:" || parsed.protocol === "http:";
    } catch (e) {
      return false;
    }
  }

  function isValidGame(game) {
    return !!game &&
      typeof game.id === "string" && /^[a-z0-9][a-z0-9-]*$/.test(game.id) &&
      typeof game.title === "string" && game.title.length > 0 &&
      STATUSES.indexOf(game.status) !== -1 &&
      LAUNCH_MODES.indexOf(game.launchMode) !== -1 &&
      (game.gameUrl === null || game.gameUrl === undefined || isSafeUrl(game.gameUrl));
  }

  function isPlayable(game) {
    return (game.status === "published" || game.status === "testing") &&
      !!game.gameUrl && isSafeUrl(game.gameUrl);
  }

  function loadCatalog() {
    return fetch("data/games.json", { cache: "no-cache" }).then(function (res) {
      if (!res.ok) throw new Error("Catalog request failed: " + res.status);
      return res.json();
    }).then(function (data) {
      if (!Array.isArray(data)) throw new Error("Catalog is not a list");
      return data.filter(isValidGame);
    });
  }

  function statusBadge(game) {
    if (game.status === "published") return "";
    return '<span class="badge badge-' + escapeHtml(game.status) + '">' +
      escapeHtml(STATUS_LABELS[game.status]) + "</span>";
  }

  function playButton(game) {
    var href = "play.html?game=" + encodeURIComponent(game.id);
    if (isPlayable(game)) {
      return '<a class="btn" href="' + href + '">▶ Play</a>';
    }
    if (game.status === "maintenance") {
      return '<a class="btn btn-ghost" href="' + href + '">Maintenance</a>';
    }
    return '<a class="btn btn-ghost" href="' + href + '">Coming Soon</a>';
  }

  function cardHtml(game) {
    var fav = window.ZoriStorage && window.ZoriStorage.isFavorite(game.id);
    return '' +
      '<article class="game-card">' +
        '<a href="play.html?game=' + encodeURIComponent(game.id) + '">' +
          '<img class="game-card-thumb" src="' + escapeHtml(game.thumbnail || "") + '" alt="' +
            escapeHtml(game.title) + ' artwork" loading="lazy">' +
        "</a>" +
        '<div class="game-card-body">' +
          "<h3>" + escapeHtml(game.title) + "</h3>" +
          (game.titleMm ? '<p class="game-card-title-mm">' + escapeHtml(game.titleMm) + "</p>" : "") +
          '<p class="game-card-desc">' + escapeHtml(game.description || "") + "</p>" +
          '<div class="game-card-meta">' +
            '<span class="badge badge-category">' + escapeHtml(game.category || "Casual") + "</span>" +
            statusBadge(game) +
          "</div>" +
          '<div class="game-card-actions">' + playButton(game) +
            '<button type="button" class="fav-btn' + (fav ? " is-fav" : "") +
              '" data-fav="' + escapeHtml(game.id) + '" aria-pressed="' + (fav ? "true" : "false") +
              '" aria-label="Toggle favorite for ' + escapeHtml(game.title) + '">♥</button>' +
          "</div>" +
        "</div>" +
      "</article>";
  }

  function renderGrid(container, games) {
    container.innerHTML = games.map(cardHtml).join("");
  }

  function stateBox(emoji, title, message) {
    return '<div class="state-box"><span class="state-emoji" aria-hidden="true">' + emoji +
      "</span><h3>" + escapeHtml(title) + "</h3><p>" + escapeHtml(message) + "</p></div>";
  }

  function loadingBox(message) {
    return '<div class="state-box"><div class="spinner" aria-hidden="true"></div><p>' +
      escapeHtml(message || "Loading games…") + "</p></div>";
  }

  window.ZoriGames = {
    loadCatalog: loadCatalog,
    isValidGame: isValidGame,
    isPlayable: isPlayable,
    isSafeUrl: isSafeUrl,
    escapeHtml: escapeHtml,
    cardHtml: cardHtml,
    renderGrid: renderGrid,
    stateBox: stateBox,
    loadingBox: loadingBox,
    statusBadge: statusBadge,
    STATUS_LABELS: STATUS_LABELS
  };
})();
