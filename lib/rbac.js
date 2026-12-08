import { getPool, query, withTransaction } from "./db.js";
import { getAllowedAdminEmails } from "./password.js";
import {
  SUPER_ADMIN_ROLE_ID,
  SUPER_ADMIN_ROLE_SLUG,
  buildEmptyPermissionsMap,
  buildFullPermissionsMap,
  getAllModuleActionEntries,
  normalizePermissionsMap,
  slugifyRoleName,
} from "./permissions.js";

let bootstrapPromise = null;
let bootstrapped = false;

/**
 * Ensures the built-in Super Admin role, its full permissions, and at least one
 * Super Admin user exist idempotently. Safe to call on startup or in migrations.
 */
export async function ensureRbacBootstrapped({ force = false } = {}) {
  if (bootstrapped && !force) return;
  if (bootstrapPromise && !force) {
    return bootstrapPromise;
  }

  bootstrapPromise = (async () => {
    try {
      await withTransaction(async (client) => {
        await client.query(
          `INSERT INTO roles (id, name, slug, description, is_system, is_super_admin, is_active)
           VALUES ($1, $2, $3, $4, TRUE, TRUE, TRUE)
           ON CONFLICT (id) DO UPDATE SET
             is_system = TRUE,
             is_super_admin = TRUE,
             is_active = TRUE`,
          [
            SUPER_ADMIN_ROLE_ID,
            "Super Admin",
            SUPER_ADMIN_ROLE_SLUG,
            "Unrestricted full access across all Liquido modules, roles, admin users, and audit logs.",
          ]
        );

        const entries = getAllModuleActionEntries();
        for (const { moduleKey, actionKey } of entries) {
          await client.query(
            `INSERT INTO role_permissions (role_id, module_key, action_key)
             VALUES ($1, $2, $3)
             ON CONFLICT (role_id, module_key, action_key) DO NOTHING`,
            [SUPER_ADMIN_ROLE_ID, moduleKey, actionKey]
          );
        }

        // Ensure the primary configured administrator(s) have Super Admin status if no Super Admin exists yet.
        const countRes = await client.query(
          `SELECT COUNT(*)::int AS count FROM admin_users WHERE is_super_admin = TRUE`
        );
        const existingSuperCount = countRes.rows[0]?.count ?? 0;

        if (existingSuperCount === 0) {
          const allowedEmails = getAllowedAdminEmails();
          if (allowedEmails.length > 0) {
            await client.query(
              `UPDATE admin_users
               SET is_super_admin = TRUE,
                   role_id = $1,
                   updated_at = NOW()
               WHERE LOWER(email) = ANY($2::text[])`,
              [SUPER_ADMIN_ROLE_ID, allowedEmails]
            );
          }

          const postCheck = await client.query(
            `SELECT COUNT(*)::int AS count FROM admin_users WHERE is_super_admin = TRUE`
          );
          if ((postCheck.rows[0]?.count ?? 0) === 0) {
            await client.query(
              `UPDATE admin_users
               SET is_super_admin = TRUE,
                   role_id = $1,
                   updated_at = NOW()
               WHERE id = (
                 SELECT id FROM admin_users
                 WHERE is_active = TRUE
                 ORDER BY created_at ASC
                 LIMIT 1
               )`,
              [SUPER_ADMIN_ROLE_ID]
            );
          }
        }
      });

      bootstrapped = true;
    } finally {
      bootstrapPromise = null;
    }
  })();

  return bootstrapPromise;
}

/**
 * Loads live RBAC context (user, role, effective permissions) from Neon for a JWT session.
 * Returns null if the user does not exist or is deactivated.
 */
export async function getAdminAccessContext(session) {
  if (!session || (!session.sub && !session.email)) {
    return null;
  }

  await ensureRbacBootstrapped();

  const pool = getPool();
  const res = await pool.query(
    `SELECT
       u.id,
       u.email,
       u.name,
       u.is_active AS user_is_active,
       u.is_super_admin AS user_is_super_admin,
       u.role_id,
       u.last_login_at,
       u.created_at AS user_created_at,
       r.id AS resolved_role_id,
       r.name AS role_name,
       r.slug AS role_slug,
       r.description AS role_description,
       r.is_system AS role_is_system,
       r.is_super_admin AS role_is_super_admin,
       r.is_active AS role_is_active
     FROM admin_users u
     LEFT JOIN roles r ON r.id = u.role_id
     WHERE ($1 <> '' AND u.id = $1)
        OR ($1 = '' AND LOWER(u.email) = LOWER($2))
     LIMIT 1`,
    [String(session.sub || ""), String(session.email || "").toLowerCase()]
  );

  if (res.rowCount === 0) {
    return null;
  }

  const row = res.rows[0];
  if (!row.user_is_active) {
    return null;
  }

  const isSuperAdmin =
    Boolean(row.user_is_super_admin) ||
    (Boolean(row.role_is_super_admin) && Boolean(row.role_is_active));

  let role = null;
  if (row.resolved_role_id) {
    role = {
      id: row.resolved_role_id,
      name: row.role_name,
      slug: row.role_slug,
      description: row.role_description || "",
      isSystem: Boolean(row.role_is_system),
      isSuperAdmin: Boolean(row.role_is_super_admin),
      isActive: Boolean(row.role_is_active),
    };
  } else if (isSuperAdmin) {
    role = {
      id: SUPER_ADMIN_ROLE_ID,
      name: "Super Admin",
      slug: SUPER_ADMIN_ROLE_SLUG,
      description: "Unrestricted full administrator access.",
      isSystem: true,
      isSuperAdmin: true,
      isActive: true,
    };
  }

  let permissions;
  if (isSuperAdmin) {
    permissions = buildFullPermissionsMap();
  } else if (role && role.isActive) {
    const permRes = await pool.query(
      `SELECT module_key, action_key
       FROM role_permissions
       WHERE role_id = $1`,
      [role.id]
    );
    permissions = normalizePermissionsMap(permRes.rows);
  } else {
    permissions = buildEmptyPermissionsMap();
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name || "",
    isActive: true,
    isSuperAdmin,
    role,
    permissions,
    lastLoginAt: row.last_login_at || null,
  };
}

/**
 * Replaces permissions for a non-Super-Admin role inside a transaction.
 */
export async function replaceRolePermissions(client, roleId, permissionsInput) {
  const normalized = normalizePermissionsMap(permissionsInput);

  await client.query(`DELETE FROM role_permissions WHERE role_id = $1`, [roleId]);

  for (const [moduleKey, actions] of Object.entries(normalized)) {
    for (const actionKey of actions) {
      await client.query(
        `INSERT INTO role_permissions (role_id, module_key, action_key)
         VALUES ($1, $2, $3)
         ON CONFLICT (role_id, module_key, action_key) DO NOTHING`,
        [roleId, moduleKey, actionKey]
      );
    }
  }

  return normalized;
}

/**
 * Generates a unique role slug, appending a numeric suffix on collisions.
 */
export async function generateUniqueRoleSlug(client, name, excludeRoleId = null) {
  const baseSlug = slugifyRoleName(name);
  let candidate = baseSlug;
  let suffix = 1;

  while (true) {
    const res = await client.query(
      `SELECT id FROM roles WHERE slug = $1 AND ($2::text IS NULL OR id <> $2) LIMIT 1`,
      [candidate, excludeRoleId]
    );
    if (res.rowCount === 0) {
      return candidate;
    }
    suffix += 1;
    candidate = `${baseSlug}-${suffix}`;
  }
}

/**
 * Loads full role rows with assigned user counts and normalized permissions.
 */
export async function listRolesWithPermissions() {
  await ensureRbacBootstrapped();

  const rolesRes = await query(
    `SELECT
       r.id,
       r.name,
       r.slug,
       r.description,
       r.is_system,
       r.is_super_admin,
       r.is_active,
       r.created_at,
       r.updated_at,
       COALESCE(u_counts.assigned_users_count, 0)::int AS assigned_users_count
     FROM roles r
     LEFT JOIN (
       SELECT role_id, COUNT(*)::int AS assigned_users_count
       FROM admin_users
       WHERE role_id IS NOT NULL
       GROUP BY role_id
     ) u_counts ON u_counts.role_id = r.id
     ORDER BY r.is_super_admin DESC, r.created_at ASC`
  );

  const permsRes = await query(
    `SELECT role_id, module_key, action_key FROM role_permissions`
  );

  const byRoleId = new Map();
  for (const row of permsRes.rows) {
    if (!byRoleId.has(row.role_id)) {
      byRoleId.set(row.role_id, []);
    }
    byRoleId.get(row.role_id).push(row);
  }

  return rolesRes.rows.map((row) => ({
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description || "",
    isSystem: Boolean(row.is_system),
    isSuperAdmin: Boolean(row.is_super_admin),
    isActive: Boolean(row.is_active),
    assignedUsersCount: Number(row.assigned_users_count || 0),
    permissions: row.is_super_admin
      ? buildFullPermissionsMap()
      : normalizePermissionsMap(byRoleId.get(row.id) || []),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}
