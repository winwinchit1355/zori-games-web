/* Zori Games — home page: catalog sections, search, category filter. */
(function () {
  "use strict";

  var catalog = [];
  var state = { query: "", category: "All" };

  function el(id) { return document.getElementById(id); }

  function byIds(ids) {
    return ids.map(function (id) {
      return catalog.filter(function (g) { return g.id === id; })[0];
    }).filter(Boolean);
  }

  function renderFeatured() {
    var wrap = el("featured");
    var game = catalog.filter(function (g) { return g.featured; })[0];
    if (!game) { el("featured-section").hidden = true; return; }
    var fav = window.ZoriStorage.isFavorite(game.id);
    var playable = window.ZoriGames.isPlayable(game);
    wrap.innerHTML =
      '<article class="featured-card">' +
        '<img src="' + window.ZoriGames.escapeHtml(game.thumbnail || "") + '" alt="' +
          window.ZoriGames.escapeHtml(game.title) + ' artwork">' +
        '<div class="featured-body">' +
          '<span class="badge">★ Featured</span>' +
          "<h3>" + window.ZoriGames.escapeHtml(game.title) + "</h3>" +
          (game.titleMm ? '<p class="game-card-title-mm">' + window.ZoriGames.escapeHtml(game.titleMm) + "</p>" : "") +
          '<p class="desc">' + window.ZoriGames.escapeHtml(game.description || "") + "</p>" +
          '<div class="game-card-actions" style="align-self:stretch">' +
            '<a class="btn" href="play.html?game=' + encodeURIComponent(game.id) + '">' +
              (playable ? "▶ Play Now" : "View Game") + "</a>" +
            '<button type="button" class="fav-btn' + (fav ? " is-fav" : "") + '" data-fav="' +
              window.ZoriGames.escapeHtml(game.id) + '" aria-pressed="' + (fav ? "true" : "false") +
              '" aria-label="Toggle favorite">♥</button>' +
          "</div>" +
        "</div>" +
      "</article>";
  }

  function renderSection(sectionId, gridId, games, emptyTitle, emptyMessage) {
    var section = el(sectionId);
    var grid = el(gridId);
    if (!games.length) {
      if (emptyTitle) {
        section.hidden = false;
        grid.className = "";
        grid.innerHTML = window.ZoriGames.stateBox("🎮", emptyTitle, emptyMessage);
      } else {
        section.hidden = true;
      }
      return;
    }
    section.hidden = false;
    grid.className = "game-grid";
    window.ZoriGames.renderGrid(grid, games);
  }

  function renderAll() {
    var filtered = window.ZoriSearch.filterGames(catalog, state.query, state.category);
    var filtering = state.query.trim() !== "" || state.category !== "All";
    renderSection("all-section", "all-games", filtered,
      filtering ? "No games found" : "No games yet",
      filtering ? "Try a different search or category." : "New games are on the way. Check back soon!");
    el("all-heading").textContent = filtering ? "Search Results" : "All Games";
  }

  function renderPersonal() {
    renderSection("favorites-section", "favorite-games",
      byIds(window.ZoriStorage.getFavorites()));
    renderSection("recent-section", "recent-games",
      byIds(window.ZoriStorage.getRecentlyPlayed()));
  }

  function renderCategories() {
    var wrap = el("category-chips");
    wrap.innerHTML = window.ZoriSearch.categoriesOf(catalog).map(function (cat) {
      return '<button type="button" class="chip" data-category="' +
        window.ZoriGames.escapeHtml(cat) + '" aria-pressed="' +
        (cat === state.category ? "true" : "false") + '">' +
        window.ZoriGames.escapeHtml(cat) + "</button>";
    }).join("");
  }

  function init() {
    el("all-games").innerHTML = window.ZoriGames.loadingBox();
    el("featured").innerHTML = window.ZoriGames.loadingBox();

    var savedCategory = window.ZoriStorage.getPreference("category", "All");
    if (typeof savedCategory === "string") state.category = savedCategory;

    el("search-input").addEventListener("input", function (event) {
      state.query = event.target.value;
      renderAll();
    });

    el("category-chips").addEventListener("click", function (event) {
      var chip = event.target.closest("[data-category]");
      if (!chip) return;
      state.category = chip.getAttribute("data-category");
      window.ZoriStorage.setPreference("category", state.category);
      renderCategories();
      renderAll();
    });

    window.ZoriFavorites.init(renderPersonal);

    window.ZoriGames.loadCatalog().then(function (games) {
      catalog = games;
      if (window.ZoriSearch.categoriesOf(catalog).indexOf(state.category) === -1) {
        state.category = "All";
      }
      renderCategories();
      renderFeatured();
      renderSection("new-section", "new-games",
        catalog.filter(function (g) { return g.isNew; }));
      renderAll();
      renderPersonal();
    }).catch(function () {
      el("featured-section").hidden = true;
      el("all-games").className = "";
      el("all-games").innerHTML = window.ZoriGames.stateBox("😢", "Could not load games",
        "Please check your connection and refresh the page.");
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})();
