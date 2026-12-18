# AGENTS.md — Zori Games Web

Owner: Win Win Chit (Boss). Brand: Zori. Studio: Zori Game Studio. Site: Zori Games.
Communicate with Boss in Myanmar; write code, docs, comments, file names,
and commit messages in English.

## Rules for development agents

1. Read the agent documentation in `.agent_docs/` before scanning source code.
2. Read `features.md` and `state.md` first.
3. Read `decisions.md` before making architecture changes.
4. Preserve existing functionality; do not break working features.
5. Update documentation after every feature change.
6. Record completed work in `.agent_docs/worklog.md`.
7. Run applicable tests after source changes.
8. Report actual test results — never fabricate them. Distinguish passed,
   failed, not run, and needs-browser/device verification.
9. Preserve repository separation: this repo is only the Zori Games website.
   Do not mix in Thaton Valley, Laravel, Movie Recap Studio, or game repos.
10. Never expose credentials or embed tokens in files.
11. Never perform unauthorized Git pushes. Commit locally only when asked
    or when the task authorizes it; push only on Boss's explicit word.
12. Never claim unverified Unity compilation or WebGL execution.
13. Avoid unnecessary large downloads and dependencies. This site is
    vanilla HTML/CSS/JS with no build step — keep it that way.
14. Maintain WebGL and future mobile compatibility: relative paths only
    (GitHub Pages subdirectory safe), mobile-first responsive layout,
    no fake player counts, reviews, or ratings.

## Project identity and stack (portal upgrade, 2026-12-17)

- Zori Games portal by Zori Game Studio. HTML5 + CSS3 + vanilla JavaScript
  (ES modules) + JSON + LocalStorage + SVG icons. No backend, no
  frameworks, no npm build. Static hosting: GitHub Pages (subdirectory
  safe, relative paths only), Cloudflare Pages, cPanel.
- Design: purple #6C5CE7 / mango #FFBE0B / coral #FF6B81 / mint #39C6A3
  on #F6F5FC; Fredoka headings, Nunito Sans body, Noto Sans Myanmar.
- Data: `data/games.json` (catalog, single source of truth),
  `data/categories.json`, `data/settings.json` (site/studio/tagline/
  socials/feature flags). Adding a game = thumbnail + banner + one
  games.json entry + playable URL. No HTML/JS edits.
- Storage keys: `zori.games.favorites.v1`, `zori.games.recent.v1`
  (max 20, `{id, playedAt}`), `zori.games.preferences.v1`. Old v0.1 keys
  are migrated automatically in `js/storage.js`.
- Reading order for agents: `.agent_docs/features.md`, then `state.md`,
  then `decisions.md` before architecture changes; inspect source only
  when needed. Update docs + `worklog.md` after every change.
- Dev: `python -m http.server 8000` then open `http://localhost:8000`.
  Tests: `node --check` equivalent for ES modules (see testing.md),
  JSON parse, relative-path grep, local serve + curl. Report honestly;
  never claim browser tests that were not run.
- Unity integration is optional postMessage only; see
  `.agent_docs/game-integration.md`. Never trust arbitrary messages.
- No fake ratings/player counts/statistics. No push without Boss's word.

## Navigation structure (2026-12-17)
- Nav: Home / Mini Games / Zori Originals / About Us / Feedback +
  search icon (global modal) + favorites heart icon. Homepage is a
  showcase only — never re-add the full catalog there.
- Collections: mini -> play.html, original -> original.html (gameHref).
- After editing js/*.js or data/games.json, run sync-fallback +
  build-bundles so file:// rendering keeps working.
