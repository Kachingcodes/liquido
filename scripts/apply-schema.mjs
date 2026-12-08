import fs from "node:fs";
import path from "node:path";
import { getPool, withTransaction } from "../lib/db.js";
import { ensureRbacBootstrapped } from "../lib/rbac.js";

const EXPECTED_TABLES = [
  "admin_users",
  "categories",
  "category_options",
  "products",
  "product_variants",
  "delivery_fees",
  "store_orders",
  "store_order_items",
  "bulk_orders",
  "inquiries",
  "testimonials",
  "faqs",
  "site_config",
  "trusted_adverts",
  "migration_log",
  "roles",
  "role_permissions",
  "admin_audit_logs",
];

const FORBIDDEN_STATEMENT_PATTERN =
  /^\s*(DROP|TRUNCATE|DELETE|UPDATE|INSERT)\b/i;
const FORBIDDEN_ALTER_DROP_PATTERN =
  /^\s*ALTER\s+TABLE\b[\s\S]*\bDROP\b/i;

/**
 * Loads environment variables from .env.local when run outside Next.js.
 */
function loadLocalEnv() {
  if (process.env.DATABASE_URL) return;
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let value = trimmed.slice(eqIdx + 1).trim();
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

/**
 * Ensures db/schema.sql contains strictly additive IF NOT EXISTS DDL only.
 */
function assertAdditiveSchemaOnly(sql) {
  const withoutComments = sql
    .replace(/--.*$/gm, "")
    .replace(/\/\*[\s\S]*?\*\//g, "");

  const statements = withoutComments
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

  for (const stmt of statements) {
    const match =
      stmt.match(FORBIDDEN_STATEMENT_PATTERN) ||
      stmt.match(FORBIDDEN_ALTER_DROP_PATTERN);
    if (match) {
      throw new Error(
        `Refusing to execute non-additive SQL statement starting with "${match[0].trim()}".`
      );
    }
  }
}

async function main() {
  loadLocalEnv();

  const schemaPath = path.resolve(process.cwd(), "db/schema.sql");
  const sql = fs.readFileSync(schemaPath, "utf8");
  assertAdditiveSchemaOnly(sql);

  const pool = getPool();
  const beforeRes = await pool.query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name`
  );
  const beforeTables = new Set(beforeRes.rows.map((r) => r.table_name));
  const unrelatedExisting = [...beforeTables].filter(
    (name) => !EXPECTED_TABLES.includes(name)
  );

  console.log(
    `Pre-check: ${beforeTables.size} existing public table(s) found (${unrelatedExisting.length} unrelated).`
  );
  console.log("Applying additive schema from db/schema.sql inside a transaction...");

  await withTransaction(async (client) => {
    await client.query(sql);
  });

  const afterRes = await pool.query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
     ORDER BY table_name`
  );

  const afterTables = new Set(afterRes.rows.map((r) => r.table_name));
  const missing = EXPECTED_TABLES.filter((name) => !afterTables.has(name));
  const lostUnrelated = unrelatedExisting.filter((name) => !afterTables.has(name));

  console.log(
    `Verified ${EXPECTED_TABLES.length - missing.length}/${EXPECTED_TABLES.length} expected tables.`
  );

  if (missing.length > 0) {
    throw new Error(
      `Missing expected tables after schema apply: ${missing.join(", ")}`
    );
  }

  if (lostUnrelated.length > 0) {
    throw new Error(
      `Unrelated tables were unexpectedly altered or missing: ${lostUnrelated.join(", ")}`
    );
  }

  await ensureRbacBootstrapped({ force: true });
  console.log("Schema applied and RBAC Super Admin bootstrap verified cleanly.");
}

main()
  .catch((error) => {
    console.error("Schema application failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await getPool().end();
    } catch {
      // Pool was not initialized
    }
  });
