import { Pool } from "pg";

const globalForPg = globalThis;

/**
 * Create and configure a singleton PostgreSQL connection pool for Neon/Postgres.
 * Reuses the pool across Next.js hot reloads in development.
 */
function createPool() {
  const rawUrl = process.env.DATABASE_URL;

  if (!rawUrl) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  // Upgrade deprecated sslmode=require alias cleanly to verify-full semantics in memory.
  const connectionString = rawUrl.replace(
    /([?&]sslmode=)require(?=&|$)/i,
    "$1verify-full"
  );

  const requiresSsl =
    connectionString.includes("sslmode=") ||
    connectionString.includes(".neon.tech") ||
    process.env.NODE_ENV === "production";

  const pool = new Pool({
    connectionString,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 20000,
    keepAlive: true,
    keepAliveInitialDelayMillis: 10000,
    ...(requiresSsl ? { ssl: { rejectUnauthorized: true } } : {}),
  });

  pool.on("error", (err) => {
    console.error("Unexpected PostgreSQL pool error:", err.message);
  });

  return pool;
}

/**
 * Returns the shared pg.Pool instance.
 */
export function getPool() {
  if (!globalForPg.__liquidoPgPool) {
    globalForPg.__liquidoPgPool = createPool();
  }

  return globalForPg.__liquidoPgPool;
}

/**
 * Executes a parameterized SQL query against the shared pool.
 *
 * @param {string} text - Parameterized SQL statement ($1, $2, ...)
 * @param {Array} [params] - Bound query parameter values
 */
export async function query(text, params = []) {
  const pool = getPool();
  try {
    return await pool.query(text, params);
  } catch (err) {
    const msg = String(err?.message || "");
    const isTransient =
      msg.includes("Connection terminated") ||
      msg.includes("connection timeout") ||
      err?.code === "ECONNRESET" ||
      err?.code === "ETIMEDOUT";
    if (!isTransient) {
      throw err;
    }
    return pool.query(text, params);
  }
}

/**
 * Executes a callback inside an explicit ACID PostgreSQL transaction.
 * Rolls back automatically if the callback throws.
 *
 * @template T
 * @param {(client: import("pg").PoolClient) => Promise<T>} fn
 * @returns {Promise<T>}
 */
export async function withTransaction(fn) {
  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch (rollbackError) {
      console.error("PostgreSQL rollback failed:", rollbackError.message);
    }
    throw error;
  } finally {
    client.release();
  }
}
