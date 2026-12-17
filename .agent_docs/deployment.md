# Deployment

Static site — deploy the repository root as-is. No build command.

GitHub Pages:
1. Push `main` (Boss authorization required).
2. Settings -> Pages -> Deploy from branch `main`, folder `/ (root)`.
3. Serves under `/zori-games-web/`; relative paths make this work.

Cloudflare Pages / cPanel: connect/upload repo root, output = root.

Connect Unity Play: set `gameUrl` to the Unity Play link, keep
`launchMode: "external"`, status `testing` -> `published`, set the
real `releaseDate`. It opens in a new tab; embedding is not assumed.

Self-hosted WebGL: put build in `games/<id>/`, set
`launchMode: "self-hosted"`, `gameUrl: "games/<id>/index.html"`.
Verify Brotli/Gzip Content-Encoding + MIME headers on the host, and
do not commit large builds unless deployment requires it.

SEO note: OG image is a relative SVG; some crawlers need absolute
PNG/JPG. When the production domain is known, add canonical URLs and
an absolute 1200x630 share image; per-game static pages would be
needed for unique social previews (dynamic meta is not crawled).

Local PostgreSQL dev (Neon-compatible): see
`.agent_docs/database-local-dev.md`. Env var
`ZORI_GAMES_DB_DATABASE_URL` locally in `.env.local`, production in
Vercel (Neon), same name. `npm run dev` = vercel dev :3000,
`npm run db:test` verifies local DB. Diagnostic `/api/db-test` is
development-only.
