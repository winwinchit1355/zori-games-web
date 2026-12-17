/* Zori Games — client-side search + category filtering (pure logic). */
const normalize = (t) => String(t || "").toLowerCase().trim();
export function matchesQuery(game, query) {
  const q = normalize(query);
  if (!q) return true;
  const haystack = [game.title, game.titleMm, game.description, game.descriptionMm,
    game.category, game.categoryLabel, ...(Array.isArray(game.tags) ? game.tags : [])]
    .map(normalize).join(" ");
  return q.split(/\s+/).every((word) => haystack.includes(word));
}
export function filterGames(games, query, category) {
  return games.filter((g) =>
    (!category || category === "all" || g.category === category) && matchesQuery(g, query));
}
