# Architecture

- ES modules, no build step. `js/app.js` = home/favorites/recent/
  static pages (body[data-page]); `js/player.js` = player page.
- `js/games.js` loads games/categories/settings JSON, validates and
  normalizes catalog entries (dedupe, enums, safe URLs, fallbacks).
- `js/components.js` shared shell helpers: cards, badges, state boxes,
  toast, favorite delegation, image fallback, offline banner,
  settings application (names/socials/feature flags).
- `js/storage.js` LocalStorage + in-memory fallback + v0.1 key
  migration; `js/favorites.js` / `js/history.js` own their v1 keys;
  `js/search.js` pure filtering; `js/share.js` share fallbacks;
  `js/utils.js` escaping/URL/date helpers.
- CSS: variables / base / layout (header, nav, footer, bottom nav) /
  components / home / play / responsive (grid 2/3/4/5/6 columns).
- All paths relative: GitHub Pages subdirectory safe. Fonts: Google
  Fonts (Fredoka/Nunito Sans/Noto Sans Myanmar) with system fallbacks.
- Launch modes: external new tab; embedded origin-validated iframe;
  self-hosted iframe under games/<id>/ (documented, no build yet).

- Collections: `collection: "mini" | "original"` separate from category.
  Routing: mini -> play.html?game=<id>, original -> original.html?game=<id>
  via gameHref() in js/games.js (cards/search/favorites/recent/featured).
  Legacy "originals" value is normalized to "original".
- js/app.js dispatches by body[data-page]: home/mini/originals/original/
  feedback/favorites/recent/static. js/components.js initShell() wires
  search modal, hamburger, favorites count on every page.
- Classic bundles: after editing js/*.js run
  `python tools/sync-fallback.py && python tools/build-bundles.py`
  so file:// rendering and embedded catalog stay consistent.
