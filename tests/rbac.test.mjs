import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

function ensureLocalEnvLoaded() {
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

const PORT = 3298;
const BASE_URL = `http://127.0.0.1:${PORT}`;
let serverProcess = null;

async function waitForServerReady(url, timeoutMs = 45000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // keep waiting
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("Timed out waiting for Next.js RBAC test server to start.");
}

test.before(async () => {
  const nextBin = path.resolve(process.cwd(), "node_modules/next/dist/bin/next");
  const hasBuild = fs.existsSync(path.resolve(process.cwd(), ".next/BUILD_ID"));
  const subcommand = hasBuild ? "start" : "dev";

  serverProcess = spawn(process.execPath, [nextBin, subcommand, "-p", String(PORT)], {
    cwd: process.cwd(),
    env: { ...process.env },
    stdio: "ignore",
  });

  await waitForServerReady(BASE_URL, 45000);
});

test.after(async () => {
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill();
  }
  const { getPool } = await import("../lib/db.js");
  await getPool().end();
});

test("Super Admin bootstrap & complete RBAC workflow: custom roles, permission enforcement, immediate updates, and audit logs", async () => {
  const { query } = await import("../lib/db.js");
  const { hashPassword } = await import("../lib/password.js");
  const { signSessionToken, SESSION_COOKIE_NAME } = await import(
    "../lib/session-token.js"
  );
  const { ensureRbacBootstrapped } = await import("../lib/rbac.js");

  await ensureRbacBootstrapped({ force: true });

  const suffix = Date.now().toString(36);
  const superAdminId = `test-rbac-super-${suffix}`;
  const superAdminEmail = `test-rbac-super-${suffix}@liquido.com`;
  const customEmail = `test-rbac-user-${suffix}@liquido.com`;
  const customRoleName = `Test Inventory Manager ${suffix}`;
  const inactiveRoleName = `Test Inactive Role ${suffix}`;
  const catId = `test-rbac-cat-${suffix}`;
  const prodId = `test-rbac-prod-${suffix}`;

  let customRoleId = null;
  let inactiveRoleId = null;
  let customUserId = null;

  try {
    // Verify primary administrator is Super Admin in Neon
    const primaryAdminRes = await query(
      `SELECT id, is_super_admin, role_id, is_active FROM admin_users WHERE LOWER(email) = 'adminkachi97@liquido.com' LIMIT 1`
    );
    if (primaryAdminRes.rowCount > 0) {
      assert.equal(primaryAdminRes.rows[0].is_super_admin, true);
      assert.equal(primaryAdminRes.rows[0].role_id, "role-super-admin");
    }

    // Create a temporary Super Admin user so production Super Admin rows aren't modified
    await query(
      `INSERT INTO admin_users (id, email, password_hash, name, is_active, is_super_admin, role_id)
       VALUES ($1, $2, $3, 'RBAC Test Super Admin', TRUE, TRUE, 'role-super-admin')`,
      [superAdminId, superAdminEmail, hashPassword("SuperPass#2026")]
    );
    const superToken = await signSessionToken({
      sub: superAdminId,
      email: superAdminEmail,
      name: "RBAC Test Super Admin",
    });
    const superCookie = `${SESSION_COOKIE_NAME}=${superToken}`;

    // 1. Protect Super Admin role from modification or deactivation
    const patchSuperRes = await fetch(
      `${BASE_URL}/api/admin/roles/role-super-admin`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: superCookie },
        body: JSON.stringify({ isActive: false, permissions: {} }),
      }
    );
    assert.equal(patchSuperRes.status, 403);

    const deleteSuperRes = await fetch(
      `${BASE_URL}/api/admin/roles/role-super-admin`,
      {
        method: "DELETE",
        headers: { Cookie: superCookie },
      }
    );
    assert.equal(deleteSuperRes.status, 403);

    // 2. Create active custom role and inactive custom role
    const createRoleRes = await fetch(`${BASE_URL}/api/admin/roles`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({
        name: customRoleName,
        description: "Can view and create products only.",
        isActive: true,
        permissions: {
          products: ["view", "create"],
        },
      }),
    });
    assert.equal(createRoleRes.status, 201);
    const createdRole = (await createRoleRes.json()).role;
    customRoleId = createdRole.id;
    assert.deepEqual(createdRole.permissions.products, ["view", "create"]);
    assert.deepEqual(createdRole.permissions.orders, []);

    // Duplicate role name rejection (case-insensitive)
    const dupRoleRes = await fetch(`${BASE_URL}/api/admin/roles`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({
        name: customRoleName.toLowerCase(),
        isActive: true,
        permissions: {},
      }),
    });
    assert.equal(dupRoleRes.status, 409);

    // Create inactive role
    const createInactiveRes = await fetch(`${BASE_URL}/api/admin/roles`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({
        name: inactiveRoleName,
        isActive: false,
        permissions: { dashboard: ["view"] },
      }),
    });
    assert.equal(createInactiveRes.status, 201);
    inactiveRoleId = (await createInactiveRes.json()).role.id;

    // 3. Reject creating user with inactive role
    const assignInactiveOnCreateRes = await fetch(`${BASE_URL}/api/admin/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({
        name: "Blocked Role User",
        email: customEmail,
        password: "UserPass#2026",
        roleId: inactiveRoleId,
      }),
    });
    assert.equal(assignInactiveOnCreateRes.status, 400);

    // 4. Create admin user assigned to active custom role and log in
    const createUserRes = await fetch(`${BASE_URL}/api/admin/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({
        name: "Test Inventory User",
        email: customEmail,
        password: "UserPass#2026",
        roleId: customRoleId,
      }),
    });
    assert.equal(createUserRes.status, 201);
    customUserId = (await createUserRes.json()).user.id;

    const loginRes = await fetch(`${BASE_URL}/api/sessionLogin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email: customEmail,
        password: "UserPass#2026",
      }),
    });
    assert.equal(loginRes.status, 200);
    const setCookieHeader = loginRes.headers.get("set-cookie") || "";
    const match = setCookieHeader.match(/liquido_session=([^;]+)/);
    assert.ok(match, "Expected liquido_session cookie on login");
    const customCookie = `${SESSION_COOKIE_NAME}=${match[1]}`;

    // 5. Verify live /api/admin/me & backend permission enforcement
    const meRes = await fetch(`${BASE_URL}/api/admin/me`, {
      headers: { Cookie: customCookie },
    });
    assert.equal(meRes.status, 200);
    const meData = await meRes.json();
    assert.equal(meData.user.isSuperAdmin, false);
    assert.deepEqual(meData.user.permissions.products, ["view", "create"]);

    // Allowed: GET /api/admin/products & GET /api/admin/categories
    assert.equal(
      (await fetch(`${BASE_URL}/api/admin/products`, { headers: { Cookie: customCookie } })).status,
      200
    );
    assert.equal(
      (await fetch(`${BASE_URL}/api/admin/categories`, { headers: { Cookie: customCookie } })).status,
      200
    );

    // Forbidden: orders, roles, bulk-orders, configuration write
    assert.equal(
      (await fetch(`${BASE_URL}/api/admin/orders`, { headers: { Cookie: customCookie } })).status,
      403
    );
    assert.equal(
      (await fetch(`${BASE_URL}/api/admin/roles`, { headers: { Cookie: customCookie } })).status,
      403
    );
    assert.equal(
      (
        await fetch(`${BASE_URL}/api/admin/categories`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Cookie: customCookie },
          body: JSON.stringify({ name: "Unauthorized Cat", options: [{ name: "Opt" }] }),
        })
      ).status,
      403
    );

    // Seed category as Super Admin and test permitted POST /api/admin/products then blocked DELETE
    const catCreateRes = await fetch(`${BASE_URL}/api/admin/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({
        id: catId,
        name: `RBAC Cat ${suffix}`,
        active: true,
        options: [{ name: `RBAC Opt ${suffix}`, active: true }],
      }),
    });
    assert.equal(catCreateRes.status, 201);
    const optId = (await catCreateRes.json()).category.options[0].id;

    const prodCreateRes = await fetch(`${BASE_URL}/api/admin/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: customCookie },
      body: JSON.stringify({
        id: prodId,
        name: `RBAC Product ${suffix}`,
        categoryId: catId,
        optionId: optId,
        variants: [{ volume: "50cl", packSize: "12", price: 1000, stock: 5 }],
      }),
    });
    assert.equal(prodCreateRes.status, 201);

    // User lacks products.delete -> HTTP 403
    const prodDeleteRes = await fetch(`${BASE_URL}/api/admin/products/${prodId}`, {
      method: "DELETE",
      headers: { Cookie: customCookie },
    });
    assert.equal(prodDeleteRes.status, 403);

    // 6. Super Admin updates custom role permissions -> immediately reflected WITHOUT re-login!
    const updatePermsRes = await fetch(
      `${BASE_URL}/api/admin/roles/${customRoleId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: superCookie },
        body: JSON.stringify({
          permissions: {
            orders: ["view"],
          },
        }),
      }
    );
    assert.equal(updatePermsRes.status, 200);

    // With the SAME cookie (no re-login): orders is now 200, products is now 403!
    assert.equal(
      (await fetch(`${BASE_URL}/api/admin/orders`, { headers: { Cookie: customCookie } })).status,
      200
    );
    assert.equal(
      (await fetch(`${BASE_URL}/api/admin/products`, { headers: { Cookie: customCookie } })).status,
      403
    );

    // 7. Reject reassigning user to an inactive role
    const reassignInactiveRes = await fetch(
      `${BASE_URL}/api/admin/users/${customUserId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: superCookie },
        body: JSON.stringify({ roleId: inactiveRoleId }),
      }
    );
    assert.equal(reassignInactiveRes.status, 400);

    // Unassigning role (roleId: null) keeps user row & immediately revokes module access
    const unassignRes = await fetch(
      `${BASE_URL}/api/admin/users/${customUserId}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Cookie: superCookie },
        body: JSON.stringify({ roleId: null }),
      }
    );
    assert.equal(unassignRes.status, 200);
    assert.equal(
      (await fetch(`${BASE_URL}/api/admin/orders`, { headers: { Cookie: customCookie } })).status,
      403
    );

    // 8. Verify Audit Trail records role/user/product changes & supports CSV export
    const auditJsonRes = await fetch(
      `${BASE_URL}/api/admin/audit-logs?limit=50`,
      { headers: { Cookie: superCookie } }
    );
    assert.equal(auditJsonRes.status, 200);
    const auditLogs = (await auditJsonRes.json()).logs;
    assert.ok(
      auditLogs.some((l) => l.targetType === "role" && l.targetId === customRoleId && l.action === "create"),
      "Audit log should record custom role creation"
    );
    assert.ok(
      auditLogs.some((l) => l.targetType === "role" && l.targetId === customRoleId && l.action === "update"),
      "Audit log should record role permission modification"
    );
    assert.ok(
      auditLogs.some((l) => l.targetType === "admin_user" && l.targetId === customUserId && l.action === "assign_role"),
      "Audit log should record role assignment/change"
    );
    assert.ok(
      auditLogs.some((l) => l.targetType === "product" && l.targetId === prodId && l.action === "create"),
      "Audit log should record product creation by custom user"
    );

    const auditCsvRes = await fetch(
      `${BASE_URL}/api/admin/audit-logs?format=csv`,
      { headers: { Cookie: superCookie } }
    );
    assert.equal(auditCsvRes.status, 200);
    assert.ok(auditCsvRes.headers.get("content-type")?.includes("text/csv"));
  } finally {
    await query("DELETE FROM products WHERE id = $1", [prodId]);
    await query("DELETE FROM categories WHERE id = $1", [catId]);
    if (customUserId) {
      await query(
        "DELETE FROM admin_audit_logs WHERE actor_user_id = ANY($1) OR target_id = ANY($2)",
        [
          [superAdminId, customUserId],
          [superAdminId, customUserId, customRoleId || "", inactiveRoleId || "", catId, prodId],
        ]
      );
      await query("DELETE FROM admin_users WHERE id = $1", [customUserId]);
    } else {
      await query(
        "DELETE FROM admin_audit_logs WHERE actor_user_id = $1 OR target_id = ANY($2)",
        [superAdminId, [superAdminId, customRoleId || "", inactiveRoleId || "", catId, prodId]]
      );
    }
    if (customRoleId) {
      await query("DELETE FROM roles WHERE id = $1", [customRoleId]);
    }
    if (inactiveRoleId) {
      await query("DELETE FROM roles WHERE id = $1", [inactiveRoleId]);
    }
    await query("DELETE FROM admin_users WHERE id = $1", [superAdminId]);
  }
});

test("Trusted Advert image deletion is gated strictly by trusted_adverts.delete permission", async () => {
  const { query } = await import("../lib/db.js");
  const { hashPassword } = await import("../lib/password.js");
  const { signSessionToken, SESSION_COOKIE_NAME } = await import(
    "../lib/session-token.js"
  );
  const { ensureRbacBootstrapped } = await import("../lib/rbac.js");

  await ensureRbacBootstrapped({ force: true });

  const suffix = Date.now().toString(36);
  const superId = `test-rbac-ta-super-${suffix}`;
  const superEmail = `test-rbac-ta-super-${suffix}@liquido.com`;
  const userEmail = `test-rbac-ta-user-${suffix}@liquido.com`;
  const roleName = `Test Trusted Advert Role ${suffix}`;
  const imgId = `test-trusted-${suffix}`;
  const passwordHash = hashPassword("TestPass123!");

  let customRoleId = null;
  let customUserId = null;

  try {
    await query(
      `INSERT INTO admin_users (id, email, name, password_hash, role_id, is_super_admin, is_active)
       VALUES ($1, $2, 'TA Super Test', $3, 'role-super-admin', TRUE, TRUE)`,
      [superId, superEmail, passwordHash]
    );

    const superToken = await signSessionToken({
      sub: superId,
      email: superEmail,
      name: "TA Super Test",
      role: "admin",
    });
    const superCookie = `${SESSION_COOKIE_NAME}=${superToken}`;

    // Role has configuration full access (including configuration.delete) and trusted_adverts view/create,
    // but NOT trusted_adverts.delete
    const roleRes = await fetch(`${BASE_URL}/api/admin/roles`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({
        name: roleName,
        description: "Can upload adverts but cannot delete trusted adverts",
        isActive: true,
        permissions: {
          configuration: ["view", "create", "edit", "delete"],
          trusted_adverts: ["view", "create"],
        },
      }),
    });
    assert.equal(roleRes.status, 201);
    customRoleId = (await roleRes.json()).role.id;

    const userRes = await fetch(`${BASE_URL}/api/admin/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({
        email: userEmail,
        name: "TA Editor User",
        password: "UserPass123!",
        roleId: customRoleId,
      }),
    });
    assert.equal(userRes.status, 201);
    customUserId = (await userRes.json()).user.id;

    const userToken = await signSessionToken({
      sub: customUserId,
      email: userEmail,
      name: "TA Editor User",
      role: "admin",
    });
    const userCookie = `${SESSION_COOKIE_NAME}=${userToken}`;

    // Can upload trusted advert image (POST)
    const createImgRes = await fetch(`${BASE_URL}/api/admin/adverts/trusted`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: userCookie },
      body: JSON.stringify({
        id: imgId,
        publicId: `liquido_trusted/${imgId}`,
        secureUrl: "https://res.cloudinary.com/demo/image/upload/sample.jpg",
        originalFilename: "test-partner-logo.jpg",
      }),
    });
    assert.equal(createImgRes.status, 201);

    // Cannot delete trusted advert image without trusted_adverts.delete -> 403
    const deniedDeleteRes = await fetch(
      `${BASE_URL}/api/admin/adverts/trusted?id=${encodeURIComponent(imgId)}`,
      { method: "DELETE", headers: { Cookie: userCookie } }
    );
    assert.equal(deniedDeleteRes.status, 403);

    // Grant trusted_adverts.delete and verify deletion succeeds with audit log
    const grantDeleteRes = await fetch(`${BASE_URL}/api/admin/roles/${customRoleId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: superCookie },
      body: JSON.stringify({
        permissions: {
          configuration: ["view", "create", "edit", "delete"],
          trusted_adverts: ["view", "create", "delete"],
        },
      }),
    });
    assert.equal(grantDeleteRes.status, 200);

    const allowedDeleteRes = await fetch(
      `${BASE_URL}/api/admin/adverts/trusted?id=${encodeURIComponent(imgId)}`,
      { method: "DELETE", headers: { Cookie: userCookie } }
    );
    assert.equal(allowedDeleteRes.status, 200);

    const remaining = await query("SELECT id FROM trusted_adverts WHERE id = $1", [imgId]);
    assert.equal(remaining.rowCount, 0);

    const auditCheck = await query(
      `SELECT module_key, action, target_type FROM admin_audit_logs
       WHERE target_id = $1 AND action = 'delete' LIMIT 1`,
      [imgId]
    );
    assert.equal(auditCheck.rowCount, 1);
    assert.equal(auditCheck.rows[0].module_key, "trusted_adverts");
    assert.equal(auditCheck.rows[0].target_type, "trusted_advert");
  } finally {
    await query("DELETE FROM trusted_adverts WHERE id = $1", [imgId]);
    await query(
      "DELETE FROM admin_audit_logs WHERE actor_user_id = ANY($1) OR target_id = ANY($2)",
      [
        [superId, customUserId || ""],
        [superId, customUserId || "", customRoleId || "", imgId],
      ]
    );
    if (customUserId) await query("DELETE FROM admin_users WHERE id = $1", [customUserId]);
    if (customRoleId) await query("DELETE FROM roles WHERE id = $1", [customRoleId]);
    await query("DELETE FROM admin_users WHERE id = $1", [superId]);
  }
});
