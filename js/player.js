/* Zori Games — game details / player page (play.html?game=<id>). */
(function () {
  "use strict";

  function el(id) { return document.getElementById(id); }
  var esc = function (v) { return window.ZoriGames.escapeHtml(v); };

  function showError(title, message) {
    el("play-root").innerHTML =
      window.ZoriGames.stateBox("😢", title, message) +
      '<p style="text-align:center"><a class="back-link" href="index.html">← Back to games</a></p>';
  }

  function launch(game, stage) {
    window.ZoriStorage.recordPlayed(game.id);
    if (game.launchMode === "external") {
      // External hosts (e.g. Unity Play) may not allow iframe embedding;
      // open through this explicit user action instead.
      window.open(game.gameUrl, "_blank", "noopener,noreferrer");
      window.ZoriFavorites.toast("Game opened in a new tab 🎮");
      return;
    }
    stage.innerHTML = '<iframe src="' + esc(game.gameUrl) + '" title="' + esc(game.title) +
      '" allow="fullscreen; autoplay" allowfullscreen></iframe>';
  }

  function render(game) {
    document.title = game.title + " — Zori Games";
    var playable = window.ZoriGames.isPlayable(game);
    var fav = window.ZoriStorage.isFavorite(game.id);

    var overlay;
    if (playable) {
      overlay = '<div class="stage-overlay"><p>Ready to play?</p>' +
        '<button type="button" class="btn" id="play-btn">▶ Play</button></div>';
    } else if (game.status === "maintenance") {
      overlay = '<div class="stage-overlay"><p>🛠 This game is under maintenance.</p>' +
        '<button type="button" class="btn" disabled>Maintenance</button></div>';
    } else {
      overlay = '<div class="stage-overlay"><p>🥭 Coming soon — we are still growing the mangoes!</p>' +
        '<button type="button" class="btn" disabled>Coming Soon</button></div>';
    }

    var howTo = Array.isArray(game.howToPlay) && game.howToPlay.length
      ? "<section><h2>How to Play</h2><ol>" +
        game.howToPlay.map(function (step) { return "<li>" + esc(step) + "</li>"; }).join("") +
        "</ol></section>"
      : "";
    var controls = game.controls
      ? "<section><h2>Controls</h2><p>" + esc(game.controls) + "</p></section>"
      : "";

    el("play-root").innerHTML =
      '<div class="play-layout">' +
        '<div class="stage-wrap">' +
          '<div class="stage" id="stage">' +
            '<img class="preview" src="' + esc(game.thumbnail || "") + '" alt="' + esc(game.title) + ' preview">' +
            overlay +
          "</div>" +
          '<div class="stage-actions">' +
            '<button type="button" class="btn btn-ghost" id="fullscreen-btn">⛶ Fullscreen</button>' +
            '<button type="button" class="fav-btn' + (fav ? " is-fav" : "") + '" data-fav="' + esc(game.id) +
              '" aria-pressed="' + (fav ? "true" : "false") + '" aria-label="Toggle favorite">♥</button>' +
            '<button type="button" class="btn btn-ghost" id="share-btn">↗ Share</button>' +
          "</div>" +
        "</div>" +
        '<div class="play-info">' +
          "<h1>" + esc(game.title) + "</h1>" +
          (game.titleMm ? '<p class="title-mm">' + esc(game.titleMm) + "</p>" : "") +
          '<div class="meta-row">' +
            '<span class="badge badge-category">' + esc(game.category || "Casual") + "</span>" +
            window.ZoriGames.statusBadge(game) +
            (game.version ? '<span class="badge badge-category">v' + esc(game.version) + "</span>" : "") +
          "</div>" +
          "<p>" + esc(game.description || "") + "</p>" +
          (game.descriptionMm ? "<p>" + esc(game.descriptionMm) + "</p>" : "") +
          howTo + controls +
          '<a class="back-link" href="index.html">← Back to games</a>' +
        "</div>" +
      "</div>";

    var stage = el("stage");
    var playBtn = el("play-btn");
    if (playBtn) {
      playBtn.addEventListener("click", function () { launch(game, stage); });
    }

    el("fullscreen-btn").addEventListener("click", function () {
      if (document.fullscreenElement) {
        document.exitFullscreen();
      } else if (stage.requestFullscreen) {
        stage.requestFullscreen().catch(function () {
          window.ZoriFavorites.toast("Fullscreen is not available here");
        });
      } else {
        window.ZoriFavorites.toast("Fullscreen is not supported in this browser");
      }
    });

    el("share-btn").addEventListener("click", function () {
      var url = window.location.href;
      var shareData = { title: game.title + " — Zori Games", text: game.description || "", url: url };
      if (navigator.share) {
        navigator.share(shareData).catch(function () { /* user cancelled */ });
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () {
          window.ZoriFavorites.toast("Link copied! Share it with friends 🎮");
        }).catch(function () {
          window.ZoriFavorites.toast("Copy this link: " + url);
        });
      } else {
        window.ZoriFavorites.toast("Copy this link: " + url);
      }
    });
  }

  function init() {
    window.ZoriFavorites.init(null);
    var id = new URLSearchParams(window.location.search).get("game");
    if (!id || !/^[a-z0-9][a-z0-9-]*$/.test(id)) {
      showError("Game not found", "This game link looks incomplete. Pick a game from the home page.");
      return;
    }
    el("play-root").innerHTML = window.ZoriGames.loadingBox("Loading game…");
    window.ZoriGames.loadCatalog().then(function (games) {
      var game = games.filter(function (g) { return g.id === id; })[0];
      if (!game) {
        showError("Game not found", "We could not find that game. It may have moved.");
        return;
      }
      render(game);
    }).catch(function () {
      showError("Could not load the game", "Please check your connection and refresh the page.");
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
