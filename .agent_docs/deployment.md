# Deployment

Static site — deploy the repository root as-is.

GitHub Pages:
1. Push `main` to GitHub.
2. Repo Settings → Pages → Deploy from branch `main`, folder `/ (root)`.
3. Site serves under `/zori-games-web/`; relative paths make this work.

Cloudflare Pages / cPanel: upload or connect the repo root; no build
command, output directory is the root.

When a game build is ready:
- Unity Play: set `gameUrl` to the Unity Play link, keep
  `launchMode: "external"`, set status `testing` → `published`.
- Self-hosted WebGL: verify compression (Brotli/Gzip) response headers
  on the host before switching launch mode to `self-hosted`.
