// Feedback submissions from the portal feedback form, read back by
// Zori Games Admin. Stored in Neon PostgreSQL (production) / local
// PostgreSQL (dev) via api/_db.js; table auto-created on first use.
//
//   POST /api/feedback  { name?, email?, type, game?, message }
//        -> 201 { ok, id }
//   GET  /api/feedback?limit=50   (admin only)
//        Authorization: Bearer <ADMIN_STATS_TOKEN>
//        -> { feedback: [{ id, name, email, type, game, message,
//                          status, createdAt }], total, generatedAt }
//
// Same bearer token as /api/admin-stats (ADMIN_STATS_TOKEN in Vercel,
// pasted into the admin UI, kept only in that browser's LocalStorage).
// No IP address or user agent is stored.
const { query } = require("./_db");
const { checkAdminToken } = require("./_analytics");

const TYPES = [
  "General Feedback", "Game Suggestion", "Bug Report",
  "Feature Request", "Website Issue", "Other",
];
const GAME_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_LIMIT = 200;

/* Returns { value } for a valid submission or { error } otherwise. */
function validateFeedback(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "JSON body is required" };
  }
  const allowed = new Set(["name", "email", "type", "game", "message"]);
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) return { error: `Unexpected field: ${key}` };
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length > 80 || /[\u0000-\u001f\u007f<>]/.test(name)) {
    return { error: "Invalid name" };
  }
  const email = typeof body.email === "string" ? body.email.trim() : "";
  if (email && (email.length > 120 || !EMAIL_RE.test(email))) {
    return { error: "Invalid email" };
  }
  if (!TYPES.includes(body.type)) return { error: "Invalid type" };
  let game = null;
  if (body.game !== undefined && body.game !== null && body.game !== "") {
    if (typeof body.game !== "string" || !GAME_ID_RE.test(body.game)) {
      return { error: "Invalid game" };
    }
    game = body.game;
  }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message.length < 5 || message.length > 2000) {
    return { error: "Invalid message" };
  }
  return { value: { name: name || null, email: email || null, type: body.type, game, message } };
}

let tableReady = null;
function ensureFeedbackTable() {
  if (!tableReady) {
    tableReady = (async () => {
      await query(
        `CREATE TABLE IF NOT EXISTS feedback (
           id bigserial PRIMARY KEY,
           name text,
           email text,
           type text NOT NULL,
           game_id text,
           message text NOT NULL,
           status text NOT NULL DEFAULT 'new'
             CHECK (status IN ('new', 'read', 'resolved')),
           created_at timestamptz NOT NULL DEFAULT now()
         )`
      );
      await query(
        `CREATE INDEX IF NOT EXISTS feedback_created_idx
           ON feedback (created_at DESC, id DESC)`
      );
    })().catch((err) => { tableReady = null; throw err; });
  }
  return tableReady;
}

async function handlePost(req, res) {
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  const { value, error } = validateFeedback(body);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  await ensureFeedbackTable();
  const inserted = await query(
    `INSERT INTO feedback (name, email, type, game_id, message)
     VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [value.name, value.email, value.type, value.game, value.message]
  );
  res.status(201).json({ ok: true, id: Number(inserted.rows[0].id) });
}

async function handleGet(req, res) {
  const auth = checkAdminToken(req, process.env.ADMIN_STATS_TOKEN);
  if (auth === "unconfigured") {
    res.status(503).json({ error: "Admin feedback not configured" });
    return;
  }
  if (!auth) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const params = new URL(req.url || "/", "http://localhost").searchParams;
  let limit = Number(params.get("limit") || 50);
  if (!Number.isInteger(limit) || limit < 1) limit = 50;
  limit = Math.min(limit, MAX_LIMIT);
  await ensureFeedbackTable();
  const rows = await query(
    `SELECT id, name, email, type, game_id, message, status, created_at
       FROM feedback ORDER BY created_at DESC, id DESC LIMIT $1`,
    [limit]
  );
  const total = await query(`SELECT count(*) AS total FROM feedback`);
  res.status(200).json({
    feedback: rows.rows.map((r) => ({
      id: Number(r.id), name: r.name, email: r.email, type: r.type,
      game: r.game_id, message: r.message, status: r.status,
      createdAt: r.created_at,
    })),
    total: Number(total.rows[0].total),
    generatedAt: new Date().toISOString(),
  });
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  // Admin dashboard runs on a different origin; GET is token-gated.
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization, Content-Type");
  try {
    if (req.method === "OPTIONS") { res.status(204).end(); return; }
    if (req.method === "POST") await handlePost(req, res);
    else if (req.method === "GET") await handleGet(req, res);
    else {
      res.setHeader("Allow", "GET, POST, OPTIONS");
      res.status(405).json({ error: "Method not allowed" });
    }
  } catch (err) {
    console.error("feedback API error:", err);
    res.status(500).json({ error: "Feedback service unavailable" });
  }
}

module.exports = handler;
module.exports.validateFeedback = validateFeedback;
module.exports.TYPES = TYPES;
