# Zori Games

A lightweight, responsive mini game portal by **Zori Studio** (owner: Win Win Chit).
Browse and play original browser mini games — no download, no sign-up.

## Tech

- HTML5 + CSS3 + vanilla JavaScript + JSON catalog
- Browser LocalStorage for favorites, recently played, and preferences
- No backend, no frameworks, no build step — static hosting ready
  (GitHub Pages, Cloudflare Pages, or any static host)

## Run locally

Serve the folder with any static server (fetch of `data/games.json`
does not work from `file://` in most browsers):

```bash
python -m http.server 8000
# open http://localhost:8000
```

## Add a game

1. Add a thumbnail under `assets/thumbnails/`.
2. Add an entry to `data/games.json`.
3. Set `status` and `gameUrl` when the build is playable.

Game statuses: `coming-soon`, `testing`, `published`, `maintenance`.
Launch modes: `external` (opens in a new tab), `embedded` / `self-hosted`
(iframe in the 9:16 player stage). Do not assume Unity Play allows iframe
embedding — use `external` for Unity Play links.

## Structure

```
index.html          Home: featured / new / all / favorites / recent
play.html           Game details + player (play.html?game=<id>)
404.html            Not-found page
css/                variables, base, components, home, play, responsive
js/                 storage, games, search, favorites, app, player
data/games.json     Game catalog (single source of truth)
assets/             branding, icons, images, thumbnails
.agent_docs/        Agent documentation — read before changing code
```

All paths are relative so the site works under a GitHub Pages
repository subdirectory (e.g. `/zori-games-web/`).
