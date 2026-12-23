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
  feature flags. SEO/OG/Twitter meta (absolute 1200x630 PNG share
  image + canonical on zori-game-studio.vercel.app), favicon, robots.txt.
- Accessibility: semantic HTML, skip link, focus-visible, aria labels,
  reduced motion, contrast-checked palette. Offline banner, catalog
  retry, invalid-id and missing-URL states. Lazy images with
  dimensions; original SVG assets incl. empty states.

Not implemented (by design): accounts, fake ratings/player counts,
dark mode, language switching, PWA. (Score API added 2026-12-17,
see below; leaderboard UI still not implemented.)

## Restructure (2026-12-17)
- Nav: Home / Mini Games / Zori Originals / About Us / Feedback +
  global search modal (grouped Mini/Originals, EN/MM, Esc/arrows/Enter)
  + favorites heart icon with count. No All Games / Recently Played text nav.
- Home showcase only: Featured, Continue Playing (recent, hidden empty),
  New Releases (real releaseDate, hidden none), Coming Soon (excludes
  featured + spotlight), Zori Originals Spotlight. No catalog/chips/search box.
- mini-games.html: mini only, search, category chips (empty hidden),
  sort Latest/Oldest/A-Z/Z-A, URL state. Old index catalog links redirect here.
- originals.html cinematic landscape cards (original only);
  original.html?game=<id> dynamic detail, empty sections hidden.
- feedback.html: validation, 2000-char counter, duplicate-submit guard,
  settings.json feedback {googleFormUrl,email,endpoint}; unconfigured =
  clear unavailable message, never fake success.
- Mobile: header logo+search+hamburger (Home/Mini Games/Zori Originals/
  About/Feedback/Recent/Privacy, added 2026-12-19),
  bottom nav Home/Mini Games/Originals/Favorites. Footer groups
  Explore/Studio/Personal/Legal + socials hidden when unconfigured.

## 2026-12-17 - Mini Games layout

A single Mini Games result uses a wide split card, stacked below 680px. The toolbar appears for two or more catalog entries, including when filtering to one result. Search remains in the global dialog.

## 2026-12-17 - Catalog placeholders and navigation

Both catalog pages end with a non-interactive Coming Soon card. Mini Games excludes it from search and category results. The mobile menu appears only at 860px and below.

## About Us portrait

About Us uses about-chase.webp with independent four-frame CSS animations for the runner and two trailing cats. Reduced motion shows a still frame. The navigation logo remains separate.

## Twilight footer

The shared footer in js/components.js draws a pixel sunset with a chick, rabbit and fox. It starts independently of catalog loading, respects reduced motion and pauses outside the viewport. Styles live in css/layout.css.

## 2026-12-17 - Twilight navigation
The shared sticky header uses nav-twilight.svg with a pixel skyline, stars and a gold current-page indicator. The mobile dropdown matches the header.
The taller header launches 12 gold and violet shooting stars with staggered starts, sizes and speeds across the viewport. Reduced motion disables them.

## Shared body background
All portal pages use the Feedback lavender dotted grid with static pixel accents from css/base.css.

## Guest identity (2026-12-17)
First visit creates a guest {name, seed} in LocalStorage
zori.games.guest.v1. Avatar is an inline SVG generated
deterministically from the seed (no image files); avatar + name chip
shows in the header on all pages (name hidden on small screens).

## Hidden games (2026-12-17)
A catalog entry with "hidden": true stays in data (detail page and
assets kept) but is filtered from home, Mini Games, Originals,
search, favorites/recent, feedback dropdown and related games.
Thaton Valley is currently hidden this way.

## Guest progress (2026-12-17)
Per-game best/last score, plays and levels in LocalStorage
zori.games.progress.v1 (js/progress.js, window.ZoriProgress).
Embedded games may postMessage {type:"zori:score", gameId, score,
level} same-origin; the player counts launches as plays and records
GAME_OVER scores. No UI yet.

## Score rank API (2026-12-17, no UI)
api/scores.js: GET ?game=<id> top 30; POST {gameId,name,avatarSeed,
score} validated insert + prune to top 30 per game in Neon/local
PostgreSQL via api/_db.js. Table auto-created on first request.
Nothing in the UI calls it yet.

## Return navigation
Game details, missing games and 404 use a shared pixel arrow key with the destination name and a descriptive accessible label.

- Boss rule (2026-12-17): per account/guest only the highest score is
  stored in the rank DB (upsert by game+name+avatarSeed, MAX score).

## Rank UI + header (2026-12-17 night)
Play page right-column Top 30 (sticky desktop), gradient-border card,
gold/silver/bronze crowns+medals top 3, own-row highlight.
Header order search -> heart -> guest avatar. Favorites = Mini Games
card size. Originals empty = Coming Soon card only.

## 2026-12-18 - Visitor/player counting (admin only)
- Anonymous visitor UUID in LocalStorage `zori.games.visitor.v1`
  (js/analytics.js); visit once per session (sessionStorage
  `zori.games.session.v1`, 30-min inactivity expiry — menu/page
  navigation does NOT add a visit), page_view once per page load,
  game_play on game
  launch in player.js launch() (not play-page view). Fire-and-forget,
  skipped on file://, failures silent. No IP/personal data stored.
- POST /api/track -> Neon `analytics_events` (auto-created + indexes,
  strict validation). GET /api/admin-stats is bearer-token gated
  (ADMIN_STATS_TOKEN env; 503 unconfigured, 401 wrong token, CORS
  GET/OPTIONS for the admin origin) and returns unique visitors
  total/today/last-7-days, visit (session) counts and separate
  page-view counts total/today/last-7-days, unique players
  total/today, total plays,
  per-game unique players + plays. Asia/Yangon calendar days.
- Counts are NEVER shown on the public portal; only Zori Games Admin
  displays them. Counting starts at deployment (no historical data).

## 2026-12-18 - Feedback wired to admin
- settings.json feedback.endpoint = /api/feedback. POST validates
  {name?,email?,type,game?,message} and inserts into Neon `feedback`
  table (auto-created, status new/read/resolved). GET is bearer-token
  gated (same ADMIN_STATS_TOKEN as admin-stats, CORS for admin origin)
  and returns latest feedback for Zori Games Admin. No IP/UA stored.

## Local Web development
npm run dev serves static files and existing API handlers on loopback port 3000 with .env.local and no Vercel prompts. npm run dev:vercel retains the CLI workflow. Verified startup and 12 passing tests. Live Neon access not tested.

## 2026-12-19 - Mobile menu main links
- Hamburger mobile menu on all 11 pages now starts with Home /
  Mini Games / Zori Originals (aria-current on the matching page;
  play.html counts as Mini Games, original.html as Zori Originals),
  followed by the existing About Us / Feedback / Recently Played /
  Privacy Policy. Bottom nav unchanged (Home/Mini Games/Originals/
  Favorites). HTML only, no JS/bundle change.

## 2026-12-19 - Brand logo circle
- Header brand icon on all pages and favicon use Boss's uploaded
  circle Zori logo (purple night-sky ring, head+chest, two-finger pose;
  assets/branding/zori-logo-circle.png, transparent corners).

## 2026-12-23 - Zori Pets (local)

Standalone pets.html, home feature and shared wallet connect embedded Fruit Catcher and Perfect Pour level events to the sibling Pets code. The Google button lives inside the profile menu. POST api/pets verifies Google tokens, manages sessions, replays guest events transactionally and persists account state and history in PostgreSQL. See ../zori-games-pets/README.md for limits and sync instructions. Web tests 16 passed. Edge checked six widths and guest earn, duplicate delivery, buy, hatch, upgrade and reload using synthetic frame events and mock GIS. Live Google and Neon not exercised.
