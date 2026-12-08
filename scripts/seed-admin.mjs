import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { getPool, query } from "../lib/db.js";
import { getAllowedAdminEmails, hashPassword } from "../lib/password.js";
import { loadLocalEnv } from "./_shared.mjs";

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--email" && argv[i + 1]) {
      args.email = argv[i + 1];
      i += 1;
    } else if (token === "--password" && argv[i + 1]) {
      args.password = argv[i + 1];
      i += 1;
    } else if (token === "--name" && argv[i + 1]) {
      args.name = argv[i + 1];
      i += 1;
    } else if (token === "--list") {
      args.list = true;
    } else if (token === "--super-admin") {
      args.superAdmin = true;
    }
  }
  return args;
}

async function promptLine(question) {
  const rl = readline.createInterface({ input, output });
  try {
    return await rl.question(question);
  } finally {
    rl.close();
  }
}

async function main() {
  loadLocalEnv();
  const args = parseArgs(process.argv.slice(2));

  if (args.list) {
    const res = await query(
      "SELECT id, email, name, is_active, created_at, updated_at FROM admin_users ORDER BY created_at ASC"
    );
    console.table(res.rows);
    return;
  }

  const configuredEmails = getAllowedAdminEmails();
  let email = (args.email || "").trim().toLowerCase();

  if (!email) {
    const defaultHint = configuredEmails[0] ? ` [${configuredEmails[0]}]` : "";
    const entered = await promptLine(`Admin email${defaultHint}: `);
    email = (entered.trim() || configuredEmails[0] || "").toLowerCase();
  }

  if (!email || !email.includes("@")) {
    throw new Error("A valid admin email is required.");
  }

  let password = args.password || process.env.ADMIN_INITIAL_PASSWORD || "";
  if (!password) {
    password = await promptLine("Admin password (min 8 chars): ");
  }

  if (password.length < 8) {
    throw new Error("Admin password must be at least 8 characters long.");
  }

  const name = (args.name || "Liquido Admin").trim();
  const passwordHash = hashPassword(password);
  const superFlag = Boolean(args.superAdmin);

  const upsertSql = `
    INSERT INTO admin_users (email, password_hash, name, is_active, is_super_admin, role_id, updated_at)
    VALUES ($1, $2, $3, TRUE, $4, CASE WHEN $4 THEN 'role-super-admin' ELSE NULL END, NOW())
    ON CONFLICT (LOWER(email))
    DO UPDATE SET
      password_hash = EXCLUDED.password_hash,
      name = CASE WHEN EXCLUDED.name <> '' THEN EXCLUDED.name ELSE admin_users.name END,
      is_active = TRUE,
      is_super_admin = admin_users.is_super_admin OR EXCLUDED.is_super_admin,
      role_id = CASE
        WHEN EXCLUDED.is_super_admin THEN 'role-super-admin'
        ELSE admin_users.role_id
      END,
      updated_at = NOW()
    RETURNING id, email, name, is_active, is_super_admin, role_id, updated_at
  `;

  const result = await query(upsertSql, [email, passwordHash, name, superFlag]);
  console.log("Admin user saved:", {
    id: result.rows[0].id,
    email: result.rows[0].email,
    name: result.rows[0].name,
    is_active: result.rows[0].is_active,
  });

  if (configuredEmails.length > 0 && !configuredEmails.includes(email)) {
    console.warn(
      "Note: this email is not listed in ADMIN_EMAILS / NEXT_PUBLIC_ADMIN_EMAILS."
    );
  }
}

main()
  .catch((error) => {
    console.error("Admin seed failed:", error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await getPool().end();
    } catch {
      // ignore
    }
  });
