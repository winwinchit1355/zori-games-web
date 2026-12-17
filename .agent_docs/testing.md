# Testing

Static checks (run after changes):
- `node --check` on every file in `js/`
- `python3 -c "import json; json.load(open('data/games.json'))"`
- Grep HTML/JS for absolute paths (`href="/`, `src="/`) — must be none,
  relative paths only.
- Serve locally (`python -m http.server`) and open index/play pages.

Manual checks still needed (browser/device):
- Search + category filter, favorites/recent persistence across reloads
- Invalid game id page, empty catalog, missing gameUrl states
- Fullscreen + share on mobile browsers; 9:16 stage on small screens

Results are recorded honestly: passed / failed / not run.
