// Local CLI database test: npm run db:test
// Loads .env.local manually (no extra dependency), never prints the URL.
const fs = require("fs");
const path = require("path");

const envPath = path.join(__dirname, "..", ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
  }
}

const { getPool } = require("../api/_db");

(async () => {
  const client = await getPool().connect();
  try {
    const one = await client.query("SELECT 1 AS ok");
    const info = await client.query(
      "SELECT current_database() AS database, version() AS version"
    );
    await client.query("CREATE TEMP TABLE zori_unicode_test (value text)");
    const sample = "သရက်သီးဖမ်းမယ်";
    await client.query("INSERT INTO zori_unicode_test (value) VALUES ($1)", [sample]);
    const back = await client.query("SELECT value FROM zori_unicode_test LIMIT 1");
    console.log("SELECT 1:", one.rows[0].ok === 1 ? "OK" : "FAIL");
    console.log("Database:", info.rows[0].database);
    console.log("Version:", info.rows[0].version);
    console.log("Burmese Unicode round-trip:", back.rows[0].value === sample ? "OK" : "FAIL");
  } finally {
    client.release();
    await getPool().end();
  }
})().catch((err) => {
  console.error("Database test failed:", err.message);
  process.exit(1);
});
