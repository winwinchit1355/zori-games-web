const test = require("node:test");
const assert = require("node:assert/strict");
const { createServer } = require("../scripts/dev");

test("local site, API validation and private files", async t => {
  const server = createServer();
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(() => { server.close(); server.closeAllConnections(); });
  const base = "http://127.0.0.1:" + server.address().port;
  for (const file of ["/", "/data/games.json", "/games/mango-catcher/", "/feedback.html"]) {
    assert.equal((await fetch(base + file)).status, 200, file);
  }
  for (const file of ["/.env.local", "/.git/config", "/api/_db.js", "/scripts/dev.js", "/package.json"]) {
    assert.equal((await fetch(base + file)).status, 404, file);
  }
  for (const route of ["track", "feedback", "scores"]) {
    const result = await fetch(base + "/api/" + route, { method: "POST", body: "{}" });
    assert.equal(result.status, 400, route);
    assert.ok((await result.json()).error);
  }
});
