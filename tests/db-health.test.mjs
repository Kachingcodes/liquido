import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

/**
 * Loads missing environment variables from .env.local for standalone node --test runs.
 */
function ensureLocalEnvLoaded() {
  if (process.env.DATABASE_URL) return;
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

ensureLocalEnvLoaded();

test("getPool returns a singleton pg.Pool instance and query executes SELECT NOW() on Neon", async () => {
  const { getPool, query } = await import("../lib/db.js");
  const poolA = getPool();
  const poolB = getPool();

  assert.equal(poolA, poolB, "Expected singleton pg.Pool across calls");

  const result = await query("SELECT 1 AS ok, NOW() AS db_time");
  assert.equal(result.rows.length, 1);
  assert.equal(result.rows[0].ok, 1);
  assert.ok(result.rows[0].db_time, "Expected non-empty db_time");
});

test("withTransaction commits on success and rolls back cleanly on error", async () => {
  const { withTransaction } = await import("../lib/db.js");

  const okResult = await withTransaction(async (client) => {
    const res = await client.query("SELECT $1::text AS val", ["phase-a"]);
    return res.rows[0].val;
  });
  assert.equal(okResult, "phase-a");

  await assert.rejects(
    withTransaction(async (client) => {
      await client.query("SELECT 1");
      throw new Error("intentional rollback check");
    }),
    /intentional rollback check/
  );
});

test("/api/health endpoint source exposes only ok/dbTime or generic error without secrets", () => {
  const routeSource = fs.readFileSync(
    path.resolve(process.cwd(), "app/api/health/route.js"),
    "utf8"
  );

  assert.ok(!routeSource.includes("DATABASE_URL"), "Route must not access or return DATABASE_URL");
  assert.ok(!routeSource.includes("stack"), "Route must not return error stacks");
});

test.after(async () => {
  const { getPool } = await import("../lib/db.js");
  await getPool().end();
});
