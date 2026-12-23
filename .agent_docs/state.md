# State

- Portal v0.2.0 implemented locally 2026-12-17 (upgrade spec):
  purple/mango design, ES modules, 7 pages, categories/settings data,
  favorites/recent pages, upgraded player + share + postMessage layer.
- Catalog: 1 game, Fruit Catcher `coming-soon`, `gameUrl: null`,
  releaseDate null (no fabricated dates; New Games section hidden).
- Static checks: see testing.md / worklog.md for actual results.
  Browser viewport/device tests: not run in this environment.
- Not pushed (awaiting Boss authorization) and not deployed.
  Next: Boss review -> push -> GitHub Pages; set Fruit Catcher
  gameUrl + status when the Unity Play build exists.

- Restructure implemented locally 2026-12-17: 11 pages, Thaton Valley
  collection=original status=in-development spotlight=true (no fabricated
  platforms/dates/story). Fruit Catcher featured mini, coming-soon.
  Feedback unconfigured (all destinations null). Not pushed.

## 2026-12-17 - Mini Games layout

Fruit Catcher is the sole published mini game. Mini Games now has a responsive single-result layout and an adaptive grid for larger catalogs.

## 2026-12-17 - Catalog placeholders and navigation

The shared catalog.css grid supersedes the single-game split layout. Two columns at 680px and up, stacked below. The placeholder is not a catalog entry.

## 2026-12-17 evening - Live + database setup

- LIVE on Vercel: https://zori-game-studio.vercel.app (repo root, no
  build command; push to main auto-deploys). Fruit Catcher published
  and playable self-hosted from games/mango-catcher/ (Phaser web
  build). Thaton Valley in-development spotlight. Feedback
  destination still unconfigured.
- OG share-preview live in code: absolute 1200x630 PNG + og:url +
  canonical per page (d0540f3, merged c7d0b2c).
- Production database: Neon PostgreSQL connected in Vercel via env
  var ZORI_GAMES_DB_DATABASE_URL (value never in git/chat). Local dev
  setup documented in database-local-dev.md (cf74057): pg pool in
  api/_db.js, dev-only /api/db-test (404 in production), local DB
  zori_games_dev / role zori_games_app. Windows PostgreSQL install
  and db:test still to be done/verified on Boss's home PC
  (G:\laragon\www\zori-games-studio\zori-games-web).
- Boss standing instruction 2026-12-17: push after every edit,
  because SSH to the home PC is unavailable; Boss pulls on the PC.
- Guest avatar + name implemented 2026-12-17 (js/guest.js,
  zori.games.guest.v1, header chip). Score rank API api/scores.js
  added 2026-12-17 (top 30 per game, table auto-created, no UI,
  not DB-tested yet). Leaderboard UI: not yet.
- 2026-12-17 night: guest SVG avatar+name live, Thaton hidden,
  Fruit Catcher live with target-fruit gameplay, Neon rank live
  (best-score-only per account), rank UI on Play page right column.
  Local PostgreSQL still not connected on Boss PC (PG up to 19
  available; db:test pending).
- About Us night valley chase banner updated locally 2026-12-17: `about.html` and `css/components.css` now render `assets/images/about-night-stage.webp` (`1024x446`, no border/shadow, content width) with `assets/images/about-chase-front.webp` (`1536x1024`, transparent runner + 2 cats) running a 15s curved far-to-near approach (`-145%` clean left exit). Not committed/pushed yet.
- Local DB decision 2026-12-17: PostgreSQL 16/17 installed on Home PC, and Boss chose to connect local dev directly to Vercel Neon via `ZORI_GAMES_DB_DATABASE_URL` in `.env.local`. `npm install` and `npm run db:test` still pending.

## 2026-12-18 - Analytics live in code, token setup pending
- Visitor/player tracking implemented (api/track.js,
  api/admin-stats.js, api/_analytics.js, js/analytics.js; unit tests
  tests/analytics.test.js 5/5, bundles rebuilt + node --check OK).
  DB-backed paths not tested here (no DB credentials in workspace).
- Boss must set ADMIN_STATS_TOKEN in Vercel env + redeploy, then paste
  the same token into the admin dashboard. Until then admin-stats
  returns 503 and the admin shows "not configured".

## Local Web development
npm run dev serves static files and existing API handlers on loopback port 3000 with .env.local and no Vercel prompts. npm run dev:vercel retains the CLI workflow. Verified startup and 12 passing tests. Live Neon access not tested.

## 2026-12-19 - Mobile menu
- Hamburger menu includes Home / Mini Games / Zori Originals on all
  pages; bottom nav unchanged.

## 2026-12-19 - Brand icon
- Header icon + favicon: assets/branding/zori-logo-circle.png
  (Boss-uploaded purple night-sky circle logo, 2026-12-19, replacing
  the lavender decor/zoom versions). Two-finger original kept.

## 2026-12-23 - Zori Pets (local)

Standalone pets.html, home feature and shared wallet connect embedded Fruit Catcher and Perfect Pour level events to the sibling Pets code. The Google button lives inside the profile menu. POST api/pets verifies Google tokens, manages sessions, replays guest events transactionally and persists account state and history in PostgreSQL. See ../zori-games-pets/README.md for limits and sync instructions. Web tests 16 passed. Edge checked six widths and guest earn, duplicate delivery, buy, hatch, upgrade and reload using synthetic frame events and mock GIS. Live Google and Neon not exercised.

## 2026-12-23 - Game builds refreshed in portal
- Fruit Catcher build from game-mango-catcher-web cdb56aa and Perfect
  Pour build from game-perfect-pour-web dac5f89 (both Zori Pets
  integration) verified identical to portal bundles; stale orphaned
  JS bundles removed from games/mango-catcher/assets and
  games/perfect-pour/assets.

## 2026-12-23 - Zori Pets assets live
- 51 pet images (egg + 5 species x 10 levels) in assets/pets/,
  512x512 transparent WebP, wired via js/pets/assets.js.

## 2026-12-23 - Zori Pets game UI
- Sanctuary background image on pet hero/cards, species tints, game
  buttons/badges/progress; functionality unchanged.
