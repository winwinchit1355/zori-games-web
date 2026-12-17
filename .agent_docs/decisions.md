# Decisions

- Vanilla HTML/CSS/JS, no frameworks/backend/npm build: lowest cost,
  static-hosting friendly, beginner-readable.
- JSON catalog instead of a database; games.json is the single source
  of truth. Categories/settings are separate JSON so adding games or
  categories needs no HTML/JS changes.
- Relative paths everywhere (GitHub Pages subdirectory).
- Unity Play = `launchMode: "external"`; iframe embedding is never
  assumed. Embedded requires same-origin or catalog `allowedOrigins`.
- Coming-soon/maintenance/missing-URL games show clear states, never
  broken Play buttons. No fake ratings/counts/dates.
- Storage keys versioned (`*.v1`); v0.1 keys migrated on load.
  Website storage is independent from Unity PlayerPrefs.
- 2026-12-17 upgrade: purple #6C5CE7 primary palette (replaces cream/
  mango v0.1), Fredoka+Nunito Sans+Noto Sans Myanmar, ES modules,
  bottom mobile nav, favorites/recent/about/privacy pages.
- Optional postMessage integration only; messages are validated and
  never trusted for competitive data. See game-integration.md.
- Original SVG placeholder artwork; final art prompts in
  asset-prompts.md.

- 2026-12-17 restructure: homepage is a curated showcase, full catalog
  lives on mini-games.html; Zori Originals get editorial landscape
  presentation, not the small grid. Feedback stays static/configurable
  via settings.json; no destination = honest unavailable state.
