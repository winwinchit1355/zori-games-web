# Architecture

- `data/games.json` is the single source of truth for the catalog.
  Adding a game = thumbnail + JSON entry + playable URL. No code change.
- `js/storage.js` — LocalStorage wrapper (`zori.games.*` keys) with
  in-memory fallback when storage is disabled/unavailable.
- `js/games.js` — catalog fetch, entry validation (id pattern, status and
  launch-mode enums, safe URLs), card rendering, loading/empty/error boxes.
- `js/search.js` — pure search + category filter logic (testable).
- `js/favorites.js` — favorite toggle via event delegation + toast.
- `js/app.js` — home page sections: featured, new, all/search results,
  favorites, recently played.
- `js/player.js` — `play.html?game=<id>`: details, 9:16 stage, launch
  handling, fullscreen, share, how-to-play.
- CSS split: variables / base / components / home / play / responsive.
- All asset and page paths are relative for GitHub Pages subdirectories.
- Launch modes: `external` opens a new tab (Unity Play safe);
  `embedded`/`self-hosted` render an iframe in the stage.
