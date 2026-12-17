// Reusable PostgreSQL pool for Vercel Serverless Functions.
// Works with local PostgreSQL and Neon (production) via the same
// environment variable name. Credentials stay server-side only.
const { Pool } = require("pg");

let pool;

function getPool() {
  if (!pool) {
    const connectionString = process.env.ZORI_GAMES_DB_DATABASE_URL;
    if (!connectionString) {
      throw new Error("ZORI_GAMES_DB_DATABASE_URL is not configured");
    }
    const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(connectionString);
    pool = new Pool({
      connectionString,
      // Neon requires SSL; local PostgreSQL usually has none.
      ssl: isLocal ? false : { rejectUnauthorized: false },
      max: 5,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    });
  }
  return pool;
}

async function query(text, params) {
  return getPool().query(text, params);
}

module.exports = { getPool, query };
