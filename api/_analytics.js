// Shared analytics helpers for /api/track and /api/admin-stats.
// Privacy: only an anonymous random visitor UUID (generated in the
// browser, kept in LocalStorage), the event type and an optional game
// id are stored. No IP address, user agent or personal data is saved.
const crypto = require("crypto");
const { query } = require("./_db");

const VISITOR_ID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const GAME_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const EVENTS = ["visit", "page_view", "game_play"];

/* Returns { value } for a valid track payload or { error } otherwise.
   Strict: unknown fields are rejected, gameId is required for
   game_play and must be absent/null for visit/page_view. */
function validateTrackEvent(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "JSON body is required" };
  }
  const allowed = new Set(["visitorId", "event", "gameId"]);
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) return { error: `Unexpected field: ${key}` };
  }
  if (typeof body.visitorId !== "string" || !VISITOR_ID_RE.test(body.visitorId)) {
    return { error: "Invalid visitorId" };
  }
  if (!EVENTS.includes(body.event)) return { error: "Invalid event" };
  let gameId = null;
  if (body.event === "game_play") {
    if (typeof body.gameId !== "string" || !GAME_ID_RE.test(body.gameId)) {
      return { error: "Invalid gameId" };
    }
    gameId = body.gameId;
  } else if (body.gameId !== undefined && body.gameId !== null) {
    return { error: "gameId is only allowed for game_play" };
  }
  return { value: { visitorId: body.visitorId.toLowerCase(), event: body.event, gameId } };
}

/* Bearer-token check for the admin stats endpoint. Returns:
   "unconfigured" when no token is set server-side, true/false otherwise.
   Comparison is constant-time for equal-length inputs. */
function checkAdminToken(req, expected) {
  if (!expected || typeof expected !== "string") return "unconfigured";
  const header = req && req.headers ? req.headers.authorization : null;
  if (typeof header !== "string") return false;
  const match = /^Bearer\s+(.+)$/.exec(header.trim());
  if (!match) return false;
  const given = Buffer.from(match[1]);
  const wanted = Buffer.from(expected);
  if (given.length !== wanted.length) return false;
  return crypto.timingSafeEqual(given, wanted);
}

let tableReady = null;
function ensureAnalyticsTable() {
  if (!tableReady) {
    tableReady = (async () => {
      await query(
        `CREATE TABLE IF NOT EXISTS analytics_events (
           id bigserial PRIMARY KEY,
           visitor_id uuid NOT NULL,
           event text NOT NULL CHECK (event IN ('visit', 'page_view', 'game_play')),
           game_id text,
           created_at timestamptz NOT NULL DEFAULT now()
         )`
      );
      /* Existing deployments have the old two-event CHECK; widen it
         once so 'visit' (one per session) can be stored. */
      await query(
        `DO $$ BEGIN
           IF NOT EXISTS (
             SELECT 1 FROM pg_constraint
              WHERE conname = 'analytics_events_event_check'
                AND pg_get_constraintdef(oid) LIKE '%visit%'
           ) THEN
             ALTER TABLE analytics_events
               DROP CONSTRAINT IF EXISTS analytics_events_event_check;
             ALTER TABLE analytics_events
               ADD CONSTRAINT analytics_events_event_check
               CHECK (event IN ('visit', 'page_view', 'game_play'));
           END IF;
         END $$`
      );
      await query(
        `CREATE INDEX IF NOT EXISTS analytics_events_event_time_idx
           ON analytics_events (event, created_at)`
      );
      await query(
        `CREATE INDEX IF NOT EXISTS analytics_events_visitor_idx
           ON analytics_events (visitor_id)`
      );
      await query(
        `CREATE INDEX IF NOT EXISTS analytics_events_game_idx
           ON analytics_events (game_id) WHERE game_id IS NOT NULL`
      );
    })().catch((err) => { tableReady = null; throw err; });
  }
  return tableReady;
}

/* Known bots/crawlers/link-preview fetchers execute JS with a fresh
   profile every time, so each hit minted a new "visitor". They are
   dropped at intake; the user agent itself is never stored. */
const BOT_UA_RE = /bot|crawl|spider|slurp|facebookexternalhit|facebot|twitterbot|linkedinbot|whatsapp|telegrambot|discordbot|preview|headless|lighthouse|pingdom|uptime|monitor|curl\/|wget|python-requests|python-urllib|axios|node-fetch|go-http-client|java\/|okhttp|scrapy|phantom|puppeteer|playwright|selenium/i;
function isBotRequest(req) {
  const ua = req && req.headers ? req.headers["user-agent"] : null;
  return typeof ua !== "string" || ua.length === 0 || BOT_UA_RE.test(ua);
}

module.exports = { validateTrackEvent, checkAdminToken, ensureAnalyticsTable, isBotRequest, EVENTS };
