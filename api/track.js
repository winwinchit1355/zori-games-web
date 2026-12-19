// Anonymous analytics intake (admin-only reporting; nothing here is
// shown on the public portal).
//
//   POST /api/track  { visitorId, event: "visit" }      (once per session)
//   POST /api/track  { visitorId, event: "page_view" }  (every page)
//   POST /api/track  { visitorId, event: "game_play", gameId }
//        -> 201 { ok: true }
//
// visitorId is a random UUID created in the browser and kept in
// LocalStorage. No IP / user-agent / personal data is stored.
const { query } = require("./_db");
const { validateTrackEvent, ensureAnalyticsTable, isBotRequest } = require("./_analytics");

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      res.status(405).json({ error: "Method not allowed" });
      return;
    }
    let body = req.body;
    if (typeof body === "string") {
      try { body = JSON.parse(body); } catch { body = null; }
    }
    if (isBotRequest(req)) { res.status(204).end(); return; }
    const { value, error } = validateTrackEvent(body);
    if (error) {
      res.status(400).json({ error });
      return;
    }
    await ensureAnalyticsTable();
    await query(
      `INSERT INTO analytics_events (visitor_id, event, game_id)
       VALUES ($1, $2, $3)`,
      [value.visitorId, value.event, value.gameId]
    );
    res.status(201).json({ ok: true });
  } catch (err) {
    console.error("track API error:", err);
    res.status(500).json({ error: "Tracking unavailable" });
  }
}

module.exports = handler;
