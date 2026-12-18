// Unit tests for feedback validation + admin auth. No database needed:
// invalid payloads and auth failures are rejected before any query.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const feedback = require("../api/feedback");
const { validateFeedback } = feedback;

function mockRes() {
  return {
    statusCode: null, body: null, headers: {},
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    end() { return this; },
  };
}

test("validateFeedback accepts a full submission", () => {
  assert.deepEqual(
    validateFeedback({ name: " Aung ", email: "a@b.co", type: "Bug Report",
      game: "mango-catcher", message: "Game froze on level 2" }).value,
    { name: "Aung", email: "a@b.co", type: "Bug Report",
      game: "mango-catcher", message: "Game froze on level 2" });
});

test("validateFeedback accepts minimal submission, nulls optionals", () => {
  assert.deepEqual(
    validateFeedback({ type: "Other", message: "Hello there" }).value,
    { name: null, email: null, type: "Other", game: null, message: "Hello there" });
});

test("validateFeedback rejects bad payloads", () => {
  const bad = [
    null, [], "x", {},
    { type: "Spam", message: "hello world" },
    { type: "Other", message: "hi" }, // too short
    { type: "Other", message: "x".repeat(2001) },
    { type: "Other", message: "hello world", email: "not-an-email" },
    { type: "Other", message: "hello world", game: "Bad Id!" },
    { type: "Other", message: "hello world", ip: "1.2.3.4" }, // unknown field
  ];
  for (const body of bad) assert.ok(validateFeedback(body).error, JSON.stringify(body));
});

test("feedback POST rejects invalid body without DB", async () => {
  const res = mockRes();
  await feedback({ method: "POST", headers: {}, body: { type: "Other" } }, res);
  assert.equal(res.statusCode, 400);
});

test("feedback GET is token-gated without DB", async () => {
  const saved = process.env.ADMIN_STATS_TOKEN;
  try {
    delete process.env.ADMIN_STATS_TOKEN;
    let res = mockRes();
    await feedback({ method: "GET", headers: {}, url: "/api/feedback" }, res);
    assert.equal(res.statusCode, 503);
    process.env.ADMIN_STATS_TOKEN = "secret-token";
    res = mockRes();
    await feedback({ method: "GET", headers: {}, url: "/api/feedback" }, res);
    assert.equal(res.statusCode, 401);
  } finally {
    if (saved === undefined) delete process.env.ADMIN_STATS_TOKEN;
    else process.env.ADMIN_STATS_TOKEN = saved;
  }
});

test("feedback rejects other methods", async () => {
  const res = mockRes();
  await feedback({ method: "DELETE", headers: {} }, res);
  assert.equal(res.statusCode, 405);
});
