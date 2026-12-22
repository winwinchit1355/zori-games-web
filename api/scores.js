// Score rank API (top 30 per game) backed by Neon PostgreSQL in
// production / local PostgreSQL in dev, via api/_db.js. Guest
// identity is name + avatar seed
// (js/guest.js regenerates the avatar SVG from the seed client-side).
//
//   GET  /api/scores?game=mango-catcher
//        -> { gameId, scores: [{ rank, name, avatarSeed, score, createdAt }] }
//   POST /api/scores  { gameId, name, avatarSeed, score }
//        -> 201 { ok, rank, inTop30, scores }  (rank null if pruned out)
//
// The scores table is created on first use and pruned to the top 30
// rows per game after every insert. Scores are client-reported, so
// this is a friendly guest ranking, not a cheat-proof leaderboard.
const { query } = require("./_db");

const GAME_ID_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const AVATAR_SEED_RE = /^[A-Za-z0-9_-]{1,64}$/;
const MAX_SCORE = 100000000;
const TOP_N = 30;

function validateGameId(gameId) {
  return typeof gameId === "string" && GAME_ID_RE.test(gameId) ? gameId : null;
}

/* Returns { value } for a valid submission or { error } otherwise. */
function validateSubmission(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { error: "JSON body is required" };
  }
  const gameId = validateGameId(body.gameId);
  if (!gameId) return { error: "Invalid gameId" };
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 32 || /[\u0000-\u001f\u007f<>]/.test(name)) {
    return { error: "Invalid name" };
  }
  if (typeof body.avatarSeed !== "string" || !AVATAR_SEED_RE.test(body.avatarSeed)) {
    return { error: "Invalid avatarSeed" };
  }
  if (!Number.isInteger(body.score) || body.score < 0 || body.score > MAX_SCORE) {
    return { error: "Invalid score" };
  }
  return { value: { gameId, name, avatarSeed: body.avatarSeed, score: body.score } };
}

let tableReady = null;
function ensureTable() {
  if (!tableReady) {
    tableReady = (async () => {
      await query(
        `CREATE TABLE IF NOT EXISTS scores (
           id serial PRIMARY KEY,
           game_id text NOT NULL,
           name text NOT NULL,
           avatar_seed text NOT NULL,
           score int NOT NULL,
           created_at timestamptz NOT NULL DEFAULT now()
         )`
      );
      // Boss rule: per account/guest only the highest score is stored.
      await query(
        `DELETE FROM scores a USING scores b
          WHERE a.game_id=b.game_id AND a.name=b.name AND a.avatar_seed=b.avatar_seed
            AND (a.score<b.score OR (a.score=b.score AND a.id>b.id))`
      );
      await query(
        `CREATE UNIQUE INDEX IF NOT EXISTS scores_guest_unique_idx
           ON scores (game_id, name, avatar_seed)`
      );
      await query(
        `CREATE INDEX IF NOT EXISTS scores_game_rank_idx
           ON scores (game_id, score DESC, created_at ASC, id ASC)`
      );
    })().catch((err) => { tableReady = null; throw err; });
  }
  return tableReady;
}

async function topScores(gameId) {
  const result = await query(
    `SELECT id, name, avatar_seed, score, created_at
       FROM scores
      WHERE game_id = $1
      ORDER BY score DESC, created_at ASC, id ASC
      LIMIT $2`,
    [gameId, TOP_N]
  );
  return result.rows.map((row, i) => ({
    rank: i + 1,
    name: row.name,
    avatarSeed: row.avatar_seed,
    score: row.score,
    createdAt: row.created_at,
    _id: row.id,
  }));
}
const publicScores = (rows) => rows.map(({ _id, ...rest }) => rest);

async function handleGet(req, res) {
  const params = new URL(req.url || "/", "http://localhost").searchParams;
  const me = params.get("me");
  if (me) {
    if (!AVATAR_SEED_RE.test(me)) {
      res.status(400).json({ error: "Invalid me parameter" });
      return;
    }
    await ensureTable();
    const result = await query(
      `SELECT game_id, name, score, created_at,
              (SELECT COUNT(*) + 1 FROM scores s2
                WHERE s2.game_id = scores.game_id AND s2.score > scores.score) AS rank
         FROM scores WHERE avatar_seed = $1
         ORDER BY game_id`,
      [me]
    );
    res.status(200).json({
      scores: result.rows.map((r) => ({
        gameId: r.game_id, name: r.name, score: r.score,
        rank: Number(r.rank), createdAt: r.created_at,
      })),
    });
    return;
  }
  const fromQuery = req.query && typeof req.query.game === "string" ? req.query.game : null;
  const fromUrl = !fromQuery && req.url
    ? new URL(req.url, "http://localhost").searchParams.get("game") : null;
  const gameId = validateGameId(fromQuery || fromUrl);
  if (!gameId) {
    res.status(400).json({ error: "Invalid or missing game parameter" });
    return;
  }
  await ensureTable();
  const scores = publicScores(await topScores(gameId));
  res.status(200).json({ gameId, scores });
}

async function handlePost(req, res) {
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch { body = null; }
  }
  const { value, error } = validateSubmission(body);
  if (error) {
    res.status(400).json({ error });
    return;
  }
  await ensureTable();
  const inserted = await query(
    `INSERT INTO scores (game_id, name, avatar_seed, score)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (game_id, name, avatar_seed)
     DO UPDATE SET score=GREATEST(scores.score, EXCLUDED.score),
                   created_at=CASE WHEN EXCLUDED.score>scores.score THEN now() ELSE scores.created_at END
     RETURNING id`,
    [value.gameId, value.name, value.avatarSeed, value.score]
  );
  const insertedId = inserted.rows[0].id;
  // Keep only the top 30 per game (ties: earlier score wins).
  await query(
    `DELETE FROM scores
      WHERE game_id = $1
        AND id NOT IN (
          SELECT id FROM scores
           WHERE game_id = $1
           ORDER BY score DESC, created_at ASC, id ASC
           LIMIT $2
        )`,
    [value.gameId, TOP_N]
  );
  const rows = await topScores(value.gameId);
  const found = rows.find((row) => row._id === insertedId);
  res.status(201).json({
    ok: true,
    gameId: value.gameId,
    rank: found ? found.rank : null,
    inTop30: Boolean(found),
    scores: publicScores(rows),
  });
}

async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  try {
    if (req.method === "GET") await handleGet(req, res);
    else if (req.method === "POST") await handlePost(req, res);
    else {
      res.setHeader("Allow", "GET, POST");
      res.status(405).json({ error: "Method not allowed" });
    }
  } catch (err) {
    console.error("scores API error:", err);
    res.status(500).json({ error: "Score service unavailable" });
  }
}

module.exports = handler;
module.exports.validateGameId = validateGameId;
module.exports.validateSubmission = validateSubmission;
