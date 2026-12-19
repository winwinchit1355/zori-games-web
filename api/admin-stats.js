// Admin-only visitor / player statistics. Never linked or shown on
// the public portal; the Zori Games Admin dashboard reads this with a
// bearer token Boss sets in Vercel (ADMIN_STATS_TOKEN) and pastes into
// the admin UI (kept only in that browser's LocalStorage).
//
//   GET /api/admin-stats
//   Authorization: Bearer <ADMIN_STATS_TOKEN>
//        -> { visitors: { total, today, last7Days },   (unique people)
//             visits:   { total, today, last7Days },   (sessions: one
//                          per tab session / 30-min inactivity gap)
//             pageViews:{ total, today, last7Days },   (every page)
//             players:  { total, today },
//             totalPlays,
//             games: [{ gameId, uniquePlayers, plays }],
//             generatedAt, timezone: "Asia/Yangon" }
//
// "Today" and "last 7 days" use Asia/Yangon calendar days
// (last 7 days = today + previous 6 days). Counts start from when
// tracking was deployed; there is no historical data before that.
const { query } = require("./_db");
const { checkAdminToken, ensureAnalyticsTable } = require("./_analytics");

// Start of today in Asia/Yangon, as a timestamptz.
/* Counts restart from the visitor-count fix (2026-12-19): earlier
   events were inflated by preview origins/bots minting fresh visitor
   ids, and with no UA/IP stored they cannot be deduplicated after the
   fact. Rows are kept, just excluded from reporting. */
const STATS_EPOCH = "timestamptz '2026-12-19 09:55:00+06:30'";
const TODAY_START =
  "(date_trunc('day', now() AT TIME ZONE 'Asia/Yangon') AT TIME ZONE 'Asia/Yangon')";

async function collectStats() {
  const totals = await query(
    `SELECT
       count(DISTINCT visitor_id) FILTER (WHERE event = 'page_view') AS visitors_total,
       count(DISTINCT visitor_id) FILTER (
         WHERE event = 'page_view' AND created_at >= ${TODAY_START}) AS visitors_today,
       count(DISTINCT visitor_id) FILTER (
         WHERE event = 'page_view'
           AND created_at >= ${TODAY_START} - interval '6 days') AS visitors_7d,
       count(*) FILTER (WHERE event = 'visit') AS visits_total,
       count(*) FILTER (
         WHERE event = 'visit' AND created_at >= ${TODAY_START}) AS visits_today,
       count(*) FILTER (
         WHERE event = 'visit'
           AND created_at >= ${TODAY_START} - interval '6 days') AS visits_7d,
       count(*) FILTER (WHERE event = 'page_view') AS pageviews_total,
       count(*) FILTER (
         WHERE event = 'page_view' AND created_at >= ${TODAY_START}) AS pageviews_today,
       count(*) FILTER (
         WHERE event = 'page_view'
           AND created_at >= ${TODAY_START} - interval '6 days') AS pageviews_7d,
       count(DISTINCT visitor_id) FILTER (WHERE event = 'game_play') AS players_total,
       count(DISTINCT visitor_id) FILTER (
         WHERE event = 'game_play' AND created_at >= ${TODAY_START}) AS players_today,
       count(*) FILTER (WHERE event = 'game_play') AS total_plays
     FROM analytics_events WHERE created_at >= ${STATS_EPOCH}`
  );
  const perGame = await query(
    `SELECT game_id,
            count(DISTINCT visitor_id) AS unique_players,
            count(*) AS plays
       FROM analytics_events
      WHERE event = 'game_play' AND game_id IS NOT NULL AND created_at >= ${STATS_EPOCH}
      GROUP BY game_id
      ORDER BY plays DESC, game_id ASC`
  );
  const row = totals.rows[0] || {};
  const num = (v) => Number(v || 0);
  return {
    visitors: {
      total: num(row.visitors_total),
      today: num(row.visitors_today),
      last7Days: num(row.visitors_7d),
    },
    visits: {
      total: num(row.visits_total),
      today: num(row.visits_today),
      last7Days: num(row.visits_7d),
    },
    pageViews: {
      total: num(row.pageviews_total),
      today: num(row.pageviews_today),
      last7Days: num(row.pageviews_7d),
    },
    players: {
      total: num(row.players_total),
      today: num(row.players_today),
    },
    totalPlays: num(row.total_plays),
    games: perGame.rows.map((g) => ({
      gameId: g.game_id,
      uniquePlayers: num(g.unique_players),
      plays: num(g.plays),
    })),
    generatedAt: new Date().toISOString(),
    timezone: "Asia/Yangon",
  };
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  // Token-gated and credential-free, so any origin may read it; the
  // admin dashboard runs on a different origin than the portal.
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization");
  try {
    if (req.method === "OPTIONS") {
      res.status(204).end();
      return;
    }
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET, OPTIONS");
      res.status(405).json({ error: "Method not allowed" });
      return;
    }
    const auth = checkAdminToken(req, process.env.ADMIN_STATS_TOKEN);
    if (auth === "unconfigured") {
      res.status(503).json({ error: "Admin stats not configured" });
      return;
    }
    if (!auth) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    await ensureAnalyticsTable();
    res.status(200).json(await collectStats());
  } catch (err) {
    console.error("admin-stats API error:", err);
    res.status(500).json({ error: "Stats unavailable" });
  }
}

module.exports = handler;
module.exports.collectStats = collectStats;
