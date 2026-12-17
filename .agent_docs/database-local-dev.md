# Local PostgreSQL Development (Windows)

Goal: local PostgreSQL compatible with Neon PostgreSQL on Vercel
Production. Same env var name everywhere:
`ZORI_GAMES_DB_DATABASE_URL`. Local development must never connect to
or modify the production database.

## Boss-side Windows installation (native, no Docker/WSL)

1. Download PostgreSQL 16 or 17 (stable, Neon-compatible) Windows
   x86-64 installer from postgresql.org (EDB installer includes
   pgAdmin 4 and command-line tools).
2. Run installer as Administrator. Keep components: PostgreSQL
   Server, pgAdmin 4, Command Line Tools.
3. Set a strong superuser (`postgres`) password; store it safely,
   never in chat/Git.
4. Port: `5432` (check nothing else uses it:
   `netstat -ano | findstr :5432`).
5. Locale/encoding: default locale, database encoding UTF-8.
   After install, set timezone to UTC in `postgresql.conf`
   (`timezone = 'UTC'`, `log_timezone = 'UTC'`) and restart service.
6. Keep "PostgreSQL" Windows Service startup = Automatic.
   Localhost-only access is the default (`listen_addresses =
   'localhost'`); do not open it to the network.

## Create database and app role

Open pgAdmin 4 or psql as `postgres`, run (replace the placeholder
password with a strong one Boss chooses; never commit it):

```sql
CREATE ROLE zori_games_app LOGIN PASSWORD 'CHANGE_ME_STRONG_PASSWORD'
  NOSUPERUSER NOCREATEDB NOCREATEROLE;
CREATE DATABASE zori_games_dev OWNER zori_games_app
  ENCODING 'UTF8' TEMPLATE template0;
```

## Project configuration

1. Copy `.env.example` to `.env.local` in the project root.
2. Fill in the local password:
   `ZORI_GAMES_DB_DATABASE_URL=postgresql://zori_games_app:<password>@localhost:5432/zori_games_dev`
3. `.env`, `.env.*` (except `.env.example`) and `.vercel/` are in
   `.gitignore`. Production keeps using the Vercel environment
   variable of the same name (Neon) — unchanged.

## Run locally

```
npm install
npm run dev        # vercel dev, http://localhost:3000
npm run db:test    # SELECT 1 + version + Burmese Unicode round-trip
```

Diagnostic endpoint (development only, 404 in production):
`GET http://localhost:3000/api/db-test`

Offline: after `npm install`, local dev and db:test work offline.
`vercel dev` first run may ask to link the project (creates
`.vercel/`, gitignored); it does not deploy.

## Start / stop PostgreSQL

- Services app: "postgresql-x64-16" (or -17) → Start/Stop.
- PowerShell (Admin): `Start-Service postgresql-x64-16` /
  `Stop-Service postgresql-x64-16` (adjust version suffix).
- pgAdmin 4: open from Start menu, register server
  host `localhost`, port `5432`, maintenance DB `zori_games_dev`,
  username `zori_games_app`.

## Troubleshooting

- `ECONNREFUSED 127.0.0.1:5432`: service stopped or wrong port.
- `password authentication failed`: `.env.local` password mismatch.
- `database "zori_games_dev" does not exist`: create it (above).
- Port in use: find process with `netstat -ano | findstr :5432`.
- SSL errors locally: `_db.js` disables SSL for localhost and
  enables it for Neon automatically.
- Never paste the production Neon URL into `.env.local`.

## Status

Repo-side prepared 2026-12-17. Windows installation itself is
Boss-side (home PC unreachable from Zori); not verified until Boss
runs `npm run db:test` and shares the output. No leaderboard, auth,
or UI changes yet.
