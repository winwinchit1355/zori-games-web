// Development-only database diagnostic. Returns 404 in production.
// Verifies connectivity, database name/version, and Burmese Unicode
// round-trip using a temporary table (nothing is persisted).
const { getPool } = require("./_db");

module.exports = async (req, res) => {
  if (process.env.VERCEL_ENV === "production") {
    res.status(404).json({ error: "Not found" });
    return;
  }
  const client = await getPool().connect();
  try {
    const one = await client.query("SELECT 1 AS ok");
    const info = await client.query(
      "SELECT current_database() AS database, version() AS version"
    );
    await client.query(
      "CREATE TEMP TABLE zori_unicode_test (value text)"
    );
    const sample = "သရက်သီးဖမ်းမယ်";
    await client.query("INSERT INTO zori_unicode_test (value) VALUES ($1)", [sample]);
    const back = await client.query("SELECT value FROM zori_unicode_test LIMIT 1");
    res.status(200).json({
      ok: one.rows[0].ok === 1,
      database: info.rows[0].database,
      version: info.rows[0].version,
      unicode: back.rows[0].value === sample,
    });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  } finally {
    client.release();
  }
};
