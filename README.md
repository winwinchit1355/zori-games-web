# Zori Games

A lightweight, responsive mini game portal by **Zori Game Studio**
(owner: Win Win Chit). Discover and play original browser mini games —
no download, no sign-up. Small Games. Big Fun.

## Tech

- HTML5 + CSS3 + vanilla JavaScript (ES modules) + JSON + LocalStorage
- Optional Node APIs for tracking, feedback and scores. No frontend build step — static hosting ready
  (GitHub Pages subdirectory-safe, Cloudflare Pages, cPanel)

## Run locally

```bash
npm install
npm run dev
# open http://localhost:3000
```

The local Node server loads ZORI_GAMES_DB_DATABASE_URL from .env.local. Use the development database. Vercel linking is optional via npm run dev:vercel.

## Add a game (no HTML/JS edits)

1. Add a 600×600 thumbnail to `assets/thumbnails/` and a 1600×700
   banner to `assets/banners/`.
2. Add one entry to `data/games.json` (see Fruit Catcher for the schema:
   tags, category id, orientation, aspectRatio, status, launchMode,
   gameUrl, releaseDate, controls, instructions).
3. Set `status`/`gameUrl` when playable. Unity Play links use
   `"launchMode": "external"` (new tab). Self-hosted WebGL builds go in
   `games/<id>/` with `"launchMode": "self-hosted"` — see
   `games/README.md` and `.agent_docs/game-integration.md`.

Categories live in `data/categories.json`; site name, tagline, social
links and feature flags in `data/settings.json`.

## Structure

```
index.html / play.html / favorites.html / recent.html
about.html / privacy.html / 404.html
css/    variables, base, layout, components, home, play, responsive
js/     app, player, games, components, storage, search,
        favorites, history, share, utils
data/   games.json, categories.json, settings.json
assets/ branding, icons, images, thumbnails, banners, fonts
games/  future self-hosted WebGL builds (README inside)
.agent_docs/  agent documentation — read before changing code
```

Favorites/recently-played are stored on the visitor's device
(`zori.games.favorites.v1`, `zori.games.recent.v1`). No accounts,
no fake ratings or player counts.

## Pages
- `index.html` showcase · `mini-games.html` catalog · `originals.html`
  Zori Originals · `original.html?game=<id>` original detail ·
  `play.html?game=<id>` mini game player · `feedback.html`
- Add a Mini Game: artwork + games.json entry with `"collection":"mini"`.
- Add a Zori Original: banner + entry with `"collection":"original"`,
  status `in-development`/`coming-soon`/`early-access`/`released`,
  optional `spotlight:true`, story/characters/screenshots/downloadLinks.
- Featured = `"featured":true`; Spotlight = `"spotlight":true` (original).
- Feedback: set `feedback.googleFormUrl` / `feedback.email` /
  `feedback.endpoint` in data/settings.json.
- After JS/data edits: `python tools/sync-fallback.py && python tools/build-bundles.py`
