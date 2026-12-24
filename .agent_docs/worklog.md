# Worklog

- 2026-12-17: Repository created, first commit `45e1685`.
- 2026-12-17: Implemented full static site v0.1.0 — home/player/404 pages,
  CSS system, JS modules (storage/games/search/favorites/app/player),
  games.json with Fruit Catcher coming-soon, original SVG branding and
  thumbnail, README, AGENTS.md, agent docs. Static checks passed;
  browser verification pending.
- 2026-12-17: Portal upgrade v0.2.0 per Boss spec — purple palette,
  Fredoka/Nunito/Noto Sans Myanmar, ES modules (components/history/
  share/utils added), categories+settings JSON, favorites/recent/
  about/privacy pages, bottom mobile nav, featured banner, upgraded
  games.json schema, player availability/embedded-origin/postMessage
  layer, share fallbacks, SEO/OG/robots, original SVG banner/empty/
  loading assets, game-integration + asset-prompts docs. Committed
  locally; NOT pushed (awaiting Boss authorization).
  Tests run: 10/10 JS modules syntax-parsed (vm.SourceTextModule),
  3/3 JSON parse, logic checks (MM/EN search, category filter,
  validation, unsafe-URL nulling, thumbnail fallback) OK, curl sweep
  of 41 paths all HTTP 200, no absolute paths/fake stats/frameworks,
  initial home weight 61 KB excl. Google Fonts. Browser viewport/
  device tests NOT run (no browser tool in this environment).

- 2026-12-17: Brand icon beside Zori Games replaced with Zori Muse avatar (assets/branding/zori-avatar.png, favicon.png).

- Brand icon cropped to upper-body so avatar is readable at small size (Boss feedback).

- Brand icon recropped head-and-shoulders circular, matching Boss screenshot reference.

- Brand icon replaced with Zori working-at-laptop avatar variant (Boss request).

- Brand icon: upper-body Zori, head tilt, wink, peace sign (Boss design choice, replaces laptop variant).

- Saved full pose source: assets/branding/zori-two-finger-pose.png ("Zori two finger pose": upper body, head tilt, wink, peace sign).

- Removed duplicate lower search box (header search only, Boss feedback). Fruit Catcher thumbnail/banner now use character basket sprite.

- Embedded catalog fallback: Featured/All Games were empty when opened via file:// (fetch blocked). Now falls back to embedded Fruit Catcher data.

- Classic JS bundles (app.bundle.js/player.bundle.js via tools/build-bundles.py) so portal renders when opened as file://; ES modules were blocked by browser CORS, leaving Featured/All empty in Boss screenshot.

- Collection tabs: Mini Games / Zori Originals (Boss naming). Thaton Valley added as coming-soon Zori Originals entry.

- Tabs simplified to All Games / Mini Games / Zori Originals only; category chips removed (Boss feedback).

- Fix: removed category-chips JS listener left after chips removal (null crash emptied Featured/All).

- All Games section heading renamed Coming Soon; Thaton Valley thumbnail/banner use thaton_valley_2d_map_v7.jpg.
- 2026-12-17: Navigation/page restructure per Boss spec — nav Home/Mini
  Games/Zori Originals/About Us/Feedback + search modal + favorites heart
  with count; homepage showcase (Featured/Continue/New/Coming Soon/
  Originals Spotlight, no catalog); new mini-games.html (search/chips/
  sort), originals.html, original.html detail, feedback.html (settings
  config, unavailable state, no fake success); mobile hamburger + bottom
  nav Home/Mini/Originals/Favorites; footer groups; collection mini|original
  (migrated from originals), in-development status, Thaton spotlight.
  Classic bundles regenerated (multiline-import bundler fix); embedded
  fallback synced via tools/sync-fallback.py. Committed locally, NOT pushed.
  Tests: bundle node --check OK, JSON OK, curl 19 paths 200, simulated
  file:// render (fetch blocked) home/mini/originals/detail/feedback OK.
  Browser viewport/device tests NOT run.

## 2026-12-17 - Mini Games layout

Updated mini-games.html, page styles and initMini. Added an empty-result reset link and rebuilt the fallback and bundles. Passed JS module and JSON parsing, local HTML path checks and git diff --check. Inspected Edge file previews at 1140px and at 390px and 320px in frames. Local HTTP timed out. No live deployment, device or multi-game interaction tests.

## 2026-12-17 - Catalog placeholders and navigation

Added the shared mystery-box Coming Soon card, aligned both catalog actions and fixed mobile navigation specificity in layout.css. Rebuilt the static bundle and synced fallback. Checked local Edge desktop and mobile frame previews for both pages. No deployment or real-device test.

## 2026-12-17 - About Us illustration

Replaced the in-page mascot with a chibi portrait and two cats. Tightened static page headers below 361px to avoid clipped controls. Verified XML, Edge desktop and 320/375px frame previews, and all eight animation instances in an isolated SVG timing test. No real-device test or deployment.

## 2026-12-17 - Local PostgreSQL dev setup (repo-side)

Added package.json (pg driver, dev/db:test scripts), api/_db.js pool
module, api/db-test.js dev-only diagnostic (404 in production),
scripts/db-test.js CLI test, .env.example, .gitignore env/vercel
rules, .agent_docs/database-local-dev.md with Windows native
install steps. Home PC unreachable via Tailscale relay, so Windows
PostgreSQL installation NOT done/verified from Zori; Boss-side steps
documented. Tests: node --check on api/scripts OK. No production DB
connection, no leaderboard/auth/UI change. Later pushed as cf74057 on Boss instruction to push after every edit
(SSH to home PC unavailable).

## 2026-12-17 - About Us running animation

Used the supplied three-row artwork from Downloads, encoded as WebP. The runner leads the ginger and tortoiseshell cats with staggered CSS cycles. Checked local Edge frames at 1000, 375 and 320px, JS and JSON parsing, and git diff --check. No physical device test or deployment.

## 2026-12-17 - OG share-preview restore + conflict-marker cleanup

Restored the stashed OG share-preview work (absolute 1200x630 PNG,
og:url + canonical per page, stale meta fixes) as d0540f3 and merged
Boss's local About Us commit e7b09c2 in c7d0b2c. A later check found
git conflict markers committed in this worklog; removed them, keeping
both the PostgreSQL and About Us entries. No UI/game change.

## 2026-12-17 - Rebuild the twilight footer

Recreated the earlier design from its description because the other workspace patch was unavailable. Aligned the brand and four navigation groups, retained credits and links, and rebuilt both bundles. Checked Edge footer previews at 1050px and 360px with pause/play label checks, JS parsing, JSON and git diff --check. No deployment or physical device test.

## 2026-12-17 - Recreate footer-inspired navbar
Rebuilt the twilight header from the footer palette and description. Preserved links, controls and footer. Checked Edge screenshots at 320, 375, 390, 861, 975, 1180 and 1240px and ran git diff --check. Menu interactions were not tested.
Raised navbar padding and extended non-interactive stars to 82vh. Verified mid-flight frames over body content in Edge at 1000px and 320px. git diff --check passed.
Expanded the effect to 12 stars on all 11 pages. Verified 4-5 active flights over the 9s cycle and inspected 1000px and 320px Edge frames.

## 2026-12-17 - Background options
Added five static CSS treatments in base.css. Scoped the About gradient separately from other static pages. Compared Edge swatches using each page's styles and body attributes, including Privacy as a control. git diff --check passed.
Applied the selected Feedback background to all 11 portal pages, removed preview overrides and verified shared stylesheet links.

## 2026-12-17 - Guest avatar + name (function 1 of 4)

Added js/guest.js: first visit creates a random guest {name, seed}
(cute name like MangoCat42) stored in LocalStorage
zori.games.guest.v1; avatar is a deterministic inline SVG generated
from the seed (background/pattern, face colour, cat/bear/bunny ears,
hair, bow/star/flower/cap, eyes, mouth, optional bell) — no image
files, no account. Chip (avatar + name, name hidden under 640px)
injected into .header-actions on every page via the bundles;
window.ZoriGuest exposes getGuest/avatarSvg for later leaderboard
use. Bundles rebuilt (guest added to build-bundles base list).
Tests: node --check both bundles OK; ES module parse OK; stubbed
DOM/LocalStorage harness OK (first-visit create, persistence,
deterministic SVG, 200/200 distinct avatars and names, corrupt
value replaced). Browser/device visual check not run. Not pushed.

## 2026-12-17 - Hide Thaton Valley (function 2 of 4)

Added "hidden": true to thaton-valley in data/games.json (fallback
synced, bundles rebuilt). normalizeGame keeps a hidden flag and
isVisible() filters hidden games from: home featured/continue/new/
coming-soon/spotlight, Mini Games, Zori Originals list, global
search, favorites/recent lists, feedback game dropdown, and player
related games. Catalog data, original.html detail code and assets
are kept (direct detail URL still resolves, unlisted). About page
mentions and originals.html meta reworded to not name it; Originals
page now shows the empty state + Coming Soon card. To unhide:
remove "hidden": true and re-sync/rebuild (restore About/meta text
if wanted). Tests: node --check bundles OK, module parse OK, JSON
OK, normalize/isVisible harness OK (mango visible, thaton hidden),
no Thaton mention left in HTML. Browser check not run. Not pushed.

## 2026-12-17 - Guest progress helper (function 3 of 4)

Added js/progress.js: per-game {bestScore, lastScore, plays, levels,
lastPlayedAt} in LocalStorage zori.games.progress.v1, validated and
sanitized on read/write. Exposes window.ZoriProgress
(getProgress/getAllProgress/recordPlay/recordScore/clearProgress),
listens for same-origin postMessage {type:"zori:score", gameId,
score, level} (counts as a completed play), and fires a
zori:progress CustomEvent after updates. Wired into play.html
player: launch counts a play (recordPlay), validated GAME_OVER with
score records it (recordScore, toast now shows Best); game messages
may carry an optional level. Bundles rebuilt (progress in base list).
Tests: node --check bundles OK, module parse OK, stubbed
LocalStorage/message harness OK (best/last/plays/levels, invalid
input rejected, same-origin score accepted, cross-origin ignored,
persistence, clear). Browser/device check not run. Not pushed.

## 2026-12-17 - Neon score rank API, no UI (function 4 of 4)

Added api/scores.js (Vercel function, existing api/_db.js pool):
GET ?game=<id> returns top 30 {rank,name,avatarSeed,score,createdAt};
POST {gameId,name,avatarSeed,score} validates input (game id and
avatar seed patterns, name 1-32 chars no control/angle brackets,
integer score 0-100,000,000), creates scores table if not exists
(id serial, game_id/name/avatar_seed text, score int, created_at
timestamptz default now, plus rank index), inserts, prunes to top
30 per game (ties: earlier wins), returns 201 {ok,rank,inTop30,
scores}. Other methods 405; DB errors return a generic 500. No UI,
nothing calls it yet. Tests: node --check OK; validation harness OK
(valid + Myanmar name accepted, 9 invalid bodies rejected, handler
400/405 paths) — all before any DB access. NOT tested against Neon
or local PostgreSQL (no credentials used here); first real request
creates the table. Not pushed.
- Renamed Mango Catcher -> Fruit Catcher (အသီးဖမ်းမယ်), new banner/thumbnail with falling fruits, slug unchanged.

## Shared return links
Updated five return links, retained their destinations and rebuilt both bundles. Checked all five views at 375px in Edge, both bundles with node --check and whitespace with git diff --check.

## 2026-12-17 - Game-over rank (Boss)
POST /api/scores already returned {rank, inTop30}; Fruit Catcher now
reads it and its Game Over panel shows "🏆 Rank #N" (or
"🏆 Top 30 မဝင်သေးဘူး" when pruned out, nothing on API failure).
New game build copied into games/mango-catcher/. Game tests 12/12,
build OK; portal api/scores.js node --check OK. Live rank display
needs a real game-over on the deployed site to verify end to end.

## About Zori Game Studio copy
Updated the studio introduction and animation description. Verified the personal name no longer appears in about.html.

## 2026-12-17 night — Guest, rank UI, Fruit Catcher (Boss)
- Guest identity: random SVG-code avatar (no image files, size) + random
  name on first visit, pinned in LocalStorage zori.games.guest.v1
  (js/guest.js), header chip. Header order: search lens -> heart ->
  avatar (881d074).
- Thaton Valley hidden via hidden:true (code/data kept); Originals page
  shows only the Coming Soon icon card when empty (no "No originals yet").
- Local progress: scores/levels/plays in LocalStorage
  zori.games.progress.v1; Neon DB stores score rank only.
- Score rank: api/scores.js top 30 per game in Neon (live verified,
  scores table works); best-score-only per account/guest (upsert
  game+name+avatarSeed, MAX, duplicates pruned, 96b306d).
- Rank UI: Play page right column (desktop sticky, mobile below game),
  whole-card gradient border, Top1 gold medal+crown / Top2 silver /
  Top3 bronze, own name highlighted.
- Fruit Catcher rename (အသီးဖမ်းမယ်) everywhere incl. play page;
  "Phaser" label removed from play page/catalog; banner = boy with
  falling fruits (moderate count, +2 right). Slug mango-catcher kept.
- Favorites cards sized like Mini Games cards (catalog.css), no Coming
  Soon card there. Back links larger pill buttons on every page.
- Removed pending items per Boss: night-landscape fold, C&H Step 3
  Myanmar, Mango poses — do not re-offer.

- 2026-12-17: Fix nested play page in game iframe (Home now navigates top window) and rank card horizontal scrollbar.

## 2026-12-17 - About Us night valley chase banner + Vercel Neon local decision
- Updated `about.html` and `css/components.css` to wrap `.about-sprite` inside `.about-stage` / `.about-scene` over `assets/images/about-night-stage.webp` (`1024x446`, borderless `var(--radius-card)`, content width matching `.prose`).
- Replaced side-profile sprite sheet with `assets/images/about-chase-front.webp` (`1536x1024`, transparent WebP: Boss-supplied 4-frame alternating front-facing runner + generated 3/4 front-left ginger and tortie cats, hair pockets and edge fringe cleaned).
- Tuned `about-approach` (`15s linear infinite` from far-right `36%,-28%` `scale(.28)` to `-145%,20%` `scale(1.22)` so tortie cat clears left edge) and `about-stride` (`.88s` runner, `.72s` ginger, `.76s` tortie). Visual check via Boss screenshots; not committed/pushed yet.
- Boss confirmed PostgreSQL installation on Home PC and decided to connect local dev to Vercel Neon via `.env.local` (`ZORI_GAMES_DB_DATABASE_URL`). `npm install`, `.env.local` pull/setup, and `npm run db:test` remain pending.

- Mobile play page fix: single-column stack under 860px (media query order bug squeezed columns on phones).
- Fruit Catcher build: Game Over death reason.

- 2026-12-17: About Us character intro — boy MC ကိုပု (Ko Pu), girl MC မမြင့် (Ma Myint) cards with existing images.

- 2026-12-18: Visitor/player counting (admin only): anonymous UUID
  LocalStorage, POST /api/track -> analytics_events, token-gated
  GET /api/admin-stats (visitors total/today/7d, players total/today,
  total plays, per-game), Asia/Yangon days, no public UI. Tests:
  node --test 5/5 (validation/auth, no DB), bundle syntax OK.
  Browser/device + live DB verification not run.
- 2026-12-18: Fruit Catcher build updated — Ko Pu movement shake fix
  (smoothed chase/lean/bob; game commits 3d9d3a4, 8d6dbc6).
- 2026-12-18: Game Over Home button untappable fix: game iframe
  sandbox now includes allow-top-navigation-by-user-activation so
  Home can navigate window.top to the Play screen (was silently
  blocked). Fruit Catcher build updated: rank line reserved above
  Play Again, drag hint really hidden on Game Over.
- 2026-12-18: Fruit Catcher build updated — difficulty up (Boss:
  start too boring): fall 250->380px/s, spawn 1.55s->0.85s, caps
  780px/s / 0.45s, first fruit .35s (game d7bbb77).
- 2026-12-18: Admin stats now also returns visit counts
  (page_view total/today/last-7-days) alongside unique visitors;
  shown only in admin panel. Tests 5/5.
- 2026-12-18: Rebranded the portal studio name from "Zori Studio" to
  "Zori Game Studio" across public page copy, SEO/OG metadata,
  settings, JavaScript fallback data, and documentation.
- 2026-12-18: Fruit Catcher difficulty tiers deployed (Easy/Normal/
  Hard menu selector, choice remembered; Hard = previous numbers).
  Same leaderboard; score report now carries difficulty (API ignores
  the extra field). Build copied into games/mango-catcher/.
- 2026-12-18: Fruit Catcher language switch deployed (flag 🇲🇲/🇬🇧
  top-left, default Myanmar, choice remembered in LocalStorage;
  single-language UI, no bilingual double text). Build copied into
  games/mango-catcher/.
- 2026-12-18: Fruit Catcher build update — real SVG flag icons
  (emoji showed "MM" on Windows), music button next to flag top-left,
  menu target line without trailing difficulty, target fruit splash
  ~1.2s at round start/Play Again in selected language.
- 2026-12-18: Fruit Catcher build update — pause End button label
  "ထွက်မယ်" (MY) / "End Game" (EN).
- 2026-12-18: Fruit Catcher build update — staged spawn flow
  (target only -> +fruit -> +stone -> 3 fruits -> 4 fruits per tier,
  smooth speed/interval interpolation).

- 2026-12-18 Fruit Catcher build: Game Over difficulty own line, Home မူလသို့.

- Added mango-gold pixel arrow and hand cursors to portal pages for mouse users.
- 2026-12-18 Fruit Catcher build: Game Over တုတ်စာ wording.
- 2026-12-18 Fruit Catcher build: Game Over miss death reason (မပုတုတ်စာ), death cause stone/wrong/miss.

## 2026-12-18 - Feedback function connected to admin
- Added api/feedback.js (POST submit + token-gated GET for admin),
  settings endpoint /api/feedback, tests/feedback.test.js.
  Tests: node --test analytics+feedback 11/11 pass. Live DB insert
  not verified from this environment (needs Vercel deploy).

## Local Web development
npm run dev serves static files and existing API handlers on loopback port 3000 with .env.local and no Vercel prompts. npm run dev:vercel retains the CLI workflow. Verified startup and 12 passing tests. Live Neon access not tested.

- 2026-12-19: Fruit Catcher build updated — miss death text မပု -> မမြင့် correction (game b559ecc).

- 2026-12-19: Fruit Catcher build updated — drag hint removed, ? help panel next to music icon (game c7ac135).

- 2026-12-19: Fruit Catcher build updated — flag/music/? icons vertical stack top-left, target bar re-centered (game 5deffae).

- 2026-12-19: Mobile hamburger menu now includes Home / Mini Games /
  Zori Originals at the top on all 11 pages (Boss: they were missing);
  existing About/Feedback/Recently Played/Privacy kept, bottom nav
  unchanged. Tests: npm test 12/12 pass; menu label order checked on
  all 11 pages. Browser/device viewport test not run.

- 2026-12-19: Header brand icon + favicon replaced with Boss-approved
  Zori logo circle (lavender gradient + stars/dots decor, derived from
  zori-two-finger-pose.png; original kept). New asset
  assets/branding/zori-logo-circle.png (512px), favicon.png regenerated
  128px, all 11 pages updated. zori-avatar.png kept in repo, no longer
  referenced by pages.

- 2026-12-19: Header brand icon + favicon replaced with zoomed
  head+chest crop of the Zori logo circle (Boss: full-body too far /
  not visible at header size). Same asset paths
  (assets/branding/zori-logo-circle.png 512px, favicon.png 128px);
  no HTML changes needed.

- 2026-12-19: Header brand icon + favicon replaced with Boss-uploaded
  circle logo (purple night-sky ring, pixel controller/clouds,
  head+chest two-finger pose). Same asset paths
  (assets/branding/zori-logo-circle.png 512px, favicon.png 128px,
  transparent corners); no HTML changes needed.
- 2026-12-19: Visitor-count fix. Counts were inflated (75 total /
  18 today while Boss alone tested): every Vercel preview origin has
  empty storage so the same device minted a new visitor id there,
  JS-executing bots/link previews did the same, and some webviews
  clear LocalStorage. Fix: track only on canonical host
  zori-game-studio.vercel.app, skip navigator.webdriver, drop known
  bot UAs at /api/track intake (UA never stored), and keep the
  visitor id in a 1-year cookie as backup synced with LocalStorage.
  Pre-fix events cannot be deduplicated (no UA/IP stored), so
  admin-stats reports from STATS_EPOCH 2026-12-19 09:55 +06:30;
  old rows kept but excluded. Tests 13/13.
- 2026-12-19: Visits = sessions, not page navigations (Boss caught
  every menu entry adding a visit). js/analytics.js sends one
  'visit' event per tab session (sessionStorage
  zori.games.session.v1, expires after 30 min without a page load);
  page_view still fires per page and is reported separately as
  pageViews. api/_analytics.js accepts 'visit' and widens the
  analytics_events CHECK constraint on existing DBs;
  api/admin-stats.js counts visits from 'visit' events (mirrored in
  zori-games-admin apps/api/reports.js + Page Views cards). Old
  page_view-based visit numbers are not carried over: visits restart
  from the first session after this deploy. Tests 13/13, bundles
  rebuilt + node --check OK.

- 2026-12-21: Perfect Pour added to portal on Boss's go-ahead ("ငါပေးတယ်
  လုပ်လိုက်တော့"). Catalog entry perfect-pour (ရေအတိအကျ လောင်းမယ်),
  thumbnail/banner, self-hosted build games/perfect-pour/ (from
  game-perfect-pour-web 7c7c0ae), embedded catalog fallback + bundles
  updated. Tests 13/13 pass.
- 2026-12-21: Perfect Pour updated to Check-button version (resume/
  continue, random target, new music, UI fixes, no pour spray).
- 2026-12-22: Google (Gmail) login added: guest play unchanged;
  logged-in players' scores/records tie to their Google account
  (seed g<sub>, Google name/photo in header, click chip to log out).
- 2026-12-22: Profile chip dropdown: rename, my scores with rank
  (GET /api/scores?me=<seed>), Google logout inside dropdown.
- 2026-12-22: Profile chip uses role=button so Boss custom hand
  cursor shows on hover (inline cursor:pointer removed).

## 2026-12-23 - Zori Pets (local)

Standalone pets.html, home feature and shared wallet connect embedded Fruit Catcher and Perfect Pour level events to the sibling Pets code. The Google button lives inside the profile menu. POST api/pets verifies Google tokens, manages sessions, replays guest events transactionally and persists account state and history in PostgreSQL. See ../zori-games-pets/README.md for limits and sync instructions. Web tests 16 passed. Edge checked six widths and guest earn, duplicate delivery, buy, hatch, upgrade and reload using synthetic frame events and mock GIS. Live Google and Neon not exercised.

- 2026-12-23: Rebuilt Fruit Catcher (game-mango-catcher-web cdb56aa,
  tests 20/20) and Perfect Pour (game-perfect-pour-web dac5f89, tests
  25/25; pulled latest via its deploy key) and re-copied dist into
  games/mango-catcher/ and games/perfect-pour/ excluding offline
  single-file HTML. Builds matched the bundles already in the portal
  from 9756741; only orphaned stale JS bundles were removed. Portal
  tests 13 pass, pets.test.js fails locally on missing
  @electric-sql/pglite module (pre-existing, unrelated).
- 2026-12-23: Zori Pets asset set added: 51 transparent 512x512 WebP
  images under assets/pets/ (egg/mystery.webp + dragon/fox/cat/wolf/
  phoenix level-01..10/idle.webp), cute chibi fantasy, distinct
  evolution per level; fox L6/L7 blue flames recolored orange/golden
  per Boss. All 51 paths configured in js/pets/assets.js. Alpha
  verified (24.5-58.2% transparent), local serve test: pets.html and
  all 51 asset URLs 200. Boss approved push/deploy 2026-12-23 night.
  zori-games-pets repo build/sync still blocked (deploy key not added).

- 2026-12-23 night: "+1 coin" toast on level-up (Boss request). Coin
  credit already existed (game ZORI_LEVEL postMessage -> player.js ->
  ZoriPets.earn -> core/api +1); only the toast was missing on play
  page. js/pets/portal.js now shows existing #toast "+1 coin 🪙"
  when an earn actually increases coins (duplicate event id = no
  toast). Verified: node --check, DOM-stub simulation (toast shown,
  duplicate deduped to 1 event), npm test 13 pass / 1 known
  pets.test.js pglite-module failure (pre-existing).

- 2026-12-23: Home pet-hero egg emoji replaced with assets/pets/egg/mystery.webp (Boss: home egg not pretty).

- 2026-12-23 night: Zori Pets game UI (Boss: game UI with background
  image). Generated sanctuary scene assets/pets/sanctuary-bg.webp
  (1200x800, 191KB, magical meadow/night sky, no characters/text).
  pets.css: hero + pet cards use scenic background with species-tinted
  overlays (dragon/fox/cat/wolf/phoenix/egg), larger pet art with glow
  pedestal, gold level badge, styled progress bar, chunky 3D game
  buttons (Upgrade gold, Hatch mint, Favorite coral), locked cards dim
  scene + grayscale pet only, mobile Collection/Egg Shop two-up grid,
  My Pets full width. portal.js only adds pet-card/species/section
  classes; ids, data hooks and logic unchanged. Home pet-hero shares
  the scenic background. Verified: node --check, local serve 200 for
  pets.html/css/bg/pet asset, npm test 13 pass / 1 pre-existing
  pets.test.js @electric-sql/pglite missing-module failure. No real
  browser/device render run; Boss phone check pending.
- 2026-12-23 night: Egg pricing per Boss: 1st egg 10 coins, then
  50/100/150/200 (+50 per egg after). js/pets/core.js eggPrice(state)
  derives bought count from eggs+pets (no migration); shared by client
  and api/pets.js server validation. Buy button shows next price and
  disables when coins < price. Test added in tests/pets.test.js;
  inline node check: prices 10,50,100,150,200,250, hatch does not
  reset, overspend blocked.
- 2026-12-24: Fix unclickable Google Sign-In button (Boss report).
  renderLogin cleared the inline-flex slot before measuring
  clientWidth, so GSI got width 0. Now width derives from profile
  menu width (200-280px), slot is full-width flex with 44px
  min-height, GSI script onerror shows a guest-play fallback note.
  Bundles rebuilt, node --check OK, npm test 13 pass / 1 pre-existing
  pets.test.js fail (missing @electric-sql/pglite). Real-browser
  click not verified here; Boss to confirm on phone.
- 2026-12-24 Google popup blocked: button clickable after width fix but
  GSI popup failed ("[GSI_LOGGER]: Failed to open popup window", Boss
  console). Flow already used renderButton (no async before popup), so
  the browser popup blocker killed window.open. Fix: initialize with
  use_fedcm_for_button:true (FedCM account chooser, no popup; popup
  fallback where FedCM unsupported) + explicit ux_mode popup + MM hint
  under button to allow popups for the site. Redirect ux_mode rejected:
  needs login_uri endpoint + Google Console redirect URI + profile
  fetch after redirect. Bundles rebuilt, node --check OK, npm test
  13 pass / 1 pre-existing pets.test.js pglite fail. Boss retest needed.

## 2026-12-24 - Persist Google profile for admin
- api/pets.js login now upserts google_users(sub,name,email,picture,
  first_seen,last_seen) so Admin > Google Users can list sign-in users.
  Existing users get profile rows on next login. node --check OK.

## 2026-12-24 - Zori Pets immersive game portal
- Boss: entering Zori Pets should feel like a game portal, not a website.
  pets.html now full-screen sanctuary scene (fixed bg + twinkling stars),
  website chrome hidden (footer/bottom nav/main nav/search/favorites),
  header restyled as slim game HUD (back button, title, coins, avatar),
  bottom game tab bar (My Pets / Egg Shop / Collection) switching screens
  inside the scene instead of long website scroll. Favorite pet is center
  stage with pedestal glow, sparkles, nameplate, play links. Glass panels
  over scene; mobile-first, desktop framed at 1120px.
- All functionality/IDs/hooks preserved (buy/hatch/upgrade/favorite,
  egg prices, coin toast, guest/Google chip in HUD).
- Tests: node --check portal.js OK, local serve pets/assets 200,
  npm test 13 pass / 1 pre-existing pets.test.js pglite fail.
  Real-browser screenshot not available here; Boss to check on phone.

## 2026-12-24 - Zori Pets no-scroll scene
- Boss: no scrolling on Pets; keep My Pets / Egg Shop / Collection tabs;
  pet should look placed IN the background scene.
- pets.css: page locked to 100dvh (fixed body, overflow hidden), screens
  fit one viewport; favorite pet stands on the meadow ground lower-center
  with soft contact shadow + subtle idle bob; nameplate is a compact
  floating plate bottom-left (centered on mobile); My Pets roster is a
  horizontal dock strip (internal x-scroll only); Egg Shop/Collection
  panels scroll internally, page never scrolls.
- Functionality/IDs/hooks unchanged. Tests: local serve 200, npm test
  13 pass / 1 pre-existing pets.test.js pglite fail.

## 2026-12-24 - Zori Pets scene only (Boss correction)
- Boss: pet in the circled center meadow spot, bottom 3 buttons enough,
  remove everything else. Previous layout had stage pet cropped at top,
  nameplate overlapping HUD, roster card panel on the scene.
- Scene now: full-screen sanctuary, favorite pet standing center on the
  meadow (feet ~76% viewport height, contact shadow, idle bob, fully
  visible), bottom My Pets / Egg Shop / Collection tab bar, minimal HUD
  (back, coins, avatar). No nameplate, headings, roster, play links,
  sparkles, or permanent note overlay on the scene.
- Tabs open panels over the scene (tap again or ✕ closes); Upgrade /
  Favorite / Buy / Hatch live inside the panels. Egg prices unchanged.
- Tests: node --check portal.js OK, local serve pets/js/css/assets 200,
  layout math desktop 1920x1080 (pet top 441px, feet 821px) and mobile
  390x844 (top 330px, feet 650px), npm test 13 pass / 1 pre-existing
  pets.test.js pglite fail. Real-browser screenshot not available here.

## 2026-12-24 — Egg Shop tab icon
- Replaced plain 🥚 emoji in Egg Shop tab button with purple mystery egg
  asset (assets/pets/egg/mystery.webp), sized to match tab icons.

## 2026-12-24 — Egg Shop wording (Boss exact text)
- Mystery Egg card text changed from "Five species · 20% each" to Boss's
  Burmese wording "ဘာကောင်လေးပေါက်မလဲဆိုတာစိတ်လှုပ်ရှားနေပြီလား" verbatim
  in js/pets/portal.js. Searched all surfaces: only one occurrence.
- Tests: node --check portal.js + bundles OK, bundles rebuilt (no diff),
  npm test 13 pass / 1 pre-existing pets.test.js pglite fail.

## 2026-12-24 — Pet on the ground (Boss: pet ကို မြေကြီးပေါ်တင်)
- Stage pet was floating above the meadow (feet ~76% viewport height).
  Lowered stage art: bottom 24dvh -> 17dvh desktop (feet ~83%),
  23dvh -> 16.5dvh mobile (feet ~83.5%), contact shadow directly under
  feet, idle bob reduced 7px -> 3px so feet stay planted.
- Layout math: desktop 1920x1080 pet top 443px / feet 896px, tab bar
  top ~982px (86px gap); mobile 390x844 top 384px / feet 705px, tab
  bar top ~746px (41px gap). No tab bar overlap.
