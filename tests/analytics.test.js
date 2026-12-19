// Unit tests for analytics validation + admin auth. No database needed:
// invalid payloads and auth failures are rejected before any query.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { validateTrackEvent, checkAdminToken, isBotRequest } = require("../api/_analytics");
const track = require("../api/track");
const adminStats = require("../api/admin-stats");

const UUID = "123e4567-e89b-42d3-a456-426614174000";

function mockRes() {
  return {
    statusCode: null, body: null, headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    end() { return this; },
  };
}

test("validateTrackEvent accepts visit, page_view and game_play", () => {
  assert.deepEqual(
    validateTrackEvent({ visitorId: UUID, event: "visit" }).value,
    { visitorId: UUID, event: "visit", gameId: null });
  assert.deepEqual(
    validateTrackEvent({ visitorId: UUID, event: "page_view" }).value,
    { visitorId: UUID, event: "page_view", gameId: null });
  assert.deepEqual(
    validateTrackEvent({ visitorId: UUID, event: "game_play", gameId: "mango-catcher" }).value,
    { visitorId: UUID, event: "game_play", gameId: "mango-catcher" });
});

test("validateTrackEvent rejects bad payloads", () => {
  const bad = [
    null, [], "x", {},
    { visitorId: "not-a-uuid", event: "page_view" },
    { visitorId: UUID, event: "click" },
    { visitorId: UUID, event: "game_play" }, // missing gameId
    { visitorId: UUID, event: "game_play", gameId: "Bad Id!" },
    { visitorId: UUID, event: "page_view", gameId: "mango-catcher" },
    { visitorId: UUID, event: "visit", gameId: "mango-catcher" },
    { visitorId: UUID, event: "page_view", ip: "1.2.3.4" }, // unknown field
  ];
  for (const body of bad) assert.ok(validateTrackEvent(body).error, JSON.stringify(body));
});

test("checkAdminToken: unconfigured / wrong / right", () => {
  const req = (authorization) => ({ headers: authorization ? { authorization } : {} });
  assert.equal(checkAdminToken(req("Bearer x"), undefined), "unconfigured");
  assert.equal(checkAdminToken(req("Bearer x"), ""), "unconfigured");
  assert.equal(checkAdminToken(req(null), "secret-token"), false);
  assert.equal(checkAdminToken(req("secret-token"), "secret-token"), false);
  assert.equal(checkAdminToken(req("Bearer wrong"), "secret-token"), false);
  assert.equal(checkAdminToken(req("Bearer secret-token"), "secret-token"), true);
});

test("track rejects non-POST and invalid bodies without DB", async () => {
  let res = mockRes();
  await track({ method: "GET", headers: {} }, res);
  assert.equal(res.statusCode, 405);
  assert.equal(res.headers["Cache-Control"], "no-store");
  res = mockRes();
  await track({ method: "POST", headers: { "user-agent": "Mozilla/5.0 Chrome/120" }, body: { event: "page_view" } }, res);
  assert.equal(res.statusCode, 400);
});

test("admin-stats: OPTIONS, 503 unconfigured, 401 wrong token", async () => {
  const saved = process.env.ADMIN_STATS_TOKEN;
  try {
    delete process.env.ADMIN_STATS_TOKEN;
    let res = mockRes();
    await adminStats({ method: "OPTIONS", headers: {} }, res);
    assert.equal(res.statusCode, 204);
    assert.equal(res.headers["Access-Control-Allow-Origin"], "*");
    res = mockRes();
    await adminStats({ method: "GET", headers: { authorization: "Bearer x" } }, res);
    assert.equal(res.statusCode, 503);
    assert.equal(res.body.error, "Admin stats not configured");
    process.env.ADMIN_STATS_TOKEN = "secret-token";
    res = mockRes();
    await adminStats({ method: "GET", headers: { authorization: "Bearer nope" } }, res);
    assert.equal(res.statusCode, 401);
    res = mockRes();
    await adminStats({ method: "POST", headers: {} }, res);
    assert.equal(res.statusCode, 405);
  } finally {
    if (saved === undefined) delete process.env.ADMIN_STATS_TOKEN;
    else process.env.ADMIN_STATS_TOKEN = saved;
  }
});

test("isBotRequest drops crawlers/previews, keeps real browsers", () => {
  const req = (ua) => ({ headers: ua ? { "user-agent": ua } : {} });
  assert.equal(isBotRequest(req("Mozilla/5.0 (compatible; Googlebot/2.1)")), true);
  assert.equal(isBotRequest(req("facebookexternalhit/1.1")), true);
  assert.equal(isBotRequest(req("curl/8.0")), true);
  assert.equal(isBotRequest(req(null)), true);
  assert.equal(isBotRequest(req("Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36")), false);
  assert.equal(isBotRequest(req("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36")), false);
});
