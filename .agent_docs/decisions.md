# Decisions

- Vanilla HTML/CSS/JS, no frameworks, no npm build: lowest cost,
  static-hosting friendly, beginner-readable. (Master Prompt §5)
- JSON catalog instead of a database; one file to add a game.
- Relative paths everywhere so GitHub Pages repo subdirectories work.
- Unity Play links use `launchMode: "external"` — iframe embedding is
  not assumed to be permitted. Self-hosted WebGL can switch to
  `embedded`/`self-hosted` later.
- Coming-soon games link to their details page with a clear
  "Coming Soon" state instead of a broken Play button.
- LocalStorage keys namespaced `zori.games.*`; graceful in-memory
  fallback when storage is unavailable. Website storage is independent
  from Unity PlayerPrefs.
- Brand colors from Master Prompt §5.2 as CSS variables.
- Original SVG placeholder artwork; replace with final art later.
