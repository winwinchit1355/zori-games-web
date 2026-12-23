const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".txt": "text/plain"
};
const routes = new Set(["pets", "scores", "feedback", "track", "admin-stats", "db-test"]);

function loadLocalEnv() {
  const file = path.join(root, ".env.local");
  if (!fs.existsSync(file)) return;
  if (process.loadEnvFile) return process.loadEnvFile(file);
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*(ZORI_GAMES_DB_DATABASE_URL|ADMIN_STATS_TOKEN)\s*=\s*(.*?)\s*$/);
    if (match) process.env[match[1]] ??= match[2].replace(/^["']|["']$/g, "");
  }
}

async function serve(req, res) {
  const url = new URL(req.url, "http://localhost");
  const name = url.pathname.slice(5);
  if (url.pathname.startsWith("/api/") && routes.has(name)) {
    req.query = Object.fromEntries(url.searchParams);
    if (req.method === "POST") {
      const chunks = [];
      let size = 0;
      for await (const chunk of req) {
        size += chunk.length;
        if (size > (name === "pets" ? 2000000 : 65536)) return res.writeHead(413).end();
        chunks.push(chunk);
      }
      req.body = Buffer.concat(chunks).toString("utf8");
    }
    res.status = code => { res.statusCode = code; return res; };
    res.json = value => {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      res.end(JSON.stringify(value));
    };
    return require("../api/" + name)(req, res);
  }
  if (!["GET", "HEAD"].includes(req.method)) return res.writeHead(405).end();
  const file = url.pathname.endsWith("/") ? url.pathname + "index.html" : url.pathname;
  const type = types[path.extname(file)];
  const allowed = /^\/(?:[\w-]+\.html|favicon\.(png|svg)|robots\.txt|(?:assets|css|js|data|games)\/(?:[\w-]+\/)*[\w.-]+)$/;
  if (!type || !allowed.test(file)) return res.writeHead(404).end();
  const data = await fs.promises.readFile(path.join(root, file));
  res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" });
  res.end(data);
}

function createServer() {
  return http.createServer((req, res) => {
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host || "")) return res.writeHead(403).end();
    if (req.headers["sec-fetch-site"] === "cross-site") return res.writeHead(403).end();
    serve(req, res).catch(err => {
      if (!res.headersSent) res.writeHead(err.code === "ENOENT" ? 404 : 500);
      res.end();
    });
  });
}

if (require.main === module) {
  loadLocalEnv();
  const port = Number(process.env.PORT || 3000);
  const server = createServer();
  server.on("error", err => {
    console.error("Local server could not start on port", port, err.code);
    process.exitCode = 1;
  });
  server.listen(port, "127.0.0.1", () => console.log("Local: http://localhost:" + server.address().port));
}
module.exports = { createServer };
