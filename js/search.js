/* Zori Games — search text + category filtering (pure logic). */
(function () {
  "use strict";

  function normalize(text) {
    return String(text || "").toLowerCase().trim();
  }

  function matchesQuery(game, query) {
    var q = normalize(query);
    if (!q) return true;
    var haystack = [game.title, game.titleMm, game.description, game.descriptionMm, game.category]
      .map(normalize).join(" ");
    return q.split(/\s+/).every(function (word) { return haystack.indexOf(word) !== -1; });
  }

  function filterGames(games, query, category) {
    return games.filter(function (game) {
      var categoryOk = !category || category === "All" || game.category === category;
      return categoryOk && matchesQuery(game, query);
    });
  }

  function categoriesOf(games) {
    var seen = {};
    var list = ["All"];
    games.forEach(function (game) {
      if (game.category && !seen[game.category]) {
        seen[game.category] = true;
        list.push(game.category);
      }
    });
    return list;
  }

  window.ZoriSearch = {
    matchesQuery: matchesQuery,
    filterGames: filterGames,
    categoriesOf: categoriesOf
  };
})();
