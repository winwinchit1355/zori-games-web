# Features

Implemented (portal upgrade 2026-12-17):
- Pages: home, play (`play.html?game=<id>`), favorites, recent, about,
  privacy, 404. Desktop nav (Home/All Games/Categories/Favorites/
  Recently Played/Search), mobile sticky header + bottom nav
  (Home/Search/Favorites/Recent, safe-area aware, active states).
- Home: featured banner from games.json, category chips from
  categories.json (empty categories hidden), recently-played preview
  (hidden when empty, View All), new games by real releaseDate
  (hidden when fewer than 2 fresh), all-games grid 2/3/4/5/6 columns
  at 320/480/768/1024/1440px, badges from real data only.
- Catalog schema: tags, banner, releaseDate, updatedAt, engine,
  platforms, controls{desktop,mobile}, instructions[]; validation +
  duplicate-id skip + safe-URL + thumbnail/banner fallbacks.
- Search EN/MM/tags/category/description, clear button, URL state
  (`?q=&category=`), combined with category filter.
- Favorites `zori.games.favorites.v1` + dedicated page + empty state;
  recently played `zori.games.recent.v1` (launch-only, dedupe, max 20,
  timestamps, clear with confirm dialog). Old keys migrated.
- Player: no auto-load, explicit Play; external = new tab
  (noopener/noreferrer, popup-blocked fallback link); embedded =
  origin-validated iframe + loading/error states + Open Game fallback;
  self-hosted documented; availability states (Play Now / Play Test
  Version / Coming Soon / Temporarily Unavailable / not available);
  fullscreen, favorite, share, how-to-play, controls, related games.
- Share: Web Share API -> clipboard -> manual-copy dialog + toast.
- Optional Unity postMessage layer with origin/source/gameId/type/
  score validation (game-integration.md).
- settings.json drives site/studio/tagline/socials (hidden when null)/
  feature flags. SEO/OG/Twitter meta, favicon, robots.txt.
- Accessibility: semantic HTML, skip link, focus-visible, aria labels,
  reduced motion, contrast-checked palette. Offline banner, catalog
  retry, invalid-id and missing-URL states. Lazy images with
  dimensions; original SVG assets incl. empty states.

Not implemented (by design): accounts, backend, leaderboards, fake
ratings/player counts, dark mode, language switching, PWA.
