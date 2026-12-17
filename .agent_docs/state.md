# State

- Portal v0.2.0 implemented locally 2026-12-17 (upgrade spec):
  purple/mango design, ES modules, 7 pages, categories/settings data,
  favorites/recent pages, upgraded player + share + postMessage layer.
- Catalog: 1 game, Mango Catcher `coming-soon`, `gameUrl: null`,
  releaseDate null (no fabricated dates; New Games section hidden).
- Static checks: see testing.md / worklog.md for actual results.
  Browser viewport/device tests: not run in this environment.
- Not pushed (awaiting Boss authorization) and not deployed.
  Next: Boss review -> push -> GitHub Pages; set Mango Catcher
  gameUrl + status when the Unity Play build exists.

- Restructure implemented locally 2026-12-17: 11 pages, Thaton Valley
  collection=original status=in-development spotlight=true (no fabricated
  platforms/dates/story). Mango Catcher featured mini, coming-soon.
  Feedback unconfigured (all destinations null). Not pushed.

## 2026-12-17 - Mini Games layout

Mango Catcher is the sole published mini game. Mini Games now has a responsive single-result layout and an adaptive grid for larger catalogs.

## 2026-12-17 - Catalog placeholders and navigation

The shared catalog.css grid supersedes the single-game split layout. Two columns at 680px and up, stacked below. The placeholder is not a catalog entry.
