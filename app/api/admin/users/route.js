import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { hashPassword, requirePermission } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import { SUPER_ADMIN_ROLE_ID } from "@/lib/permissions";
import { ensureRbacBootstrapped } from "@/lib/rbac";

function mapUserRow(row) {
  const role = row.resolved_role_id
    ? {
        id: row.resolved_role_id,
        name: row.role_name,
        slug: row.role_slug,
        isActive: Boolean(row.role_is_active),
        isSuperAdmin: Boolean(row.role_is_super_admin),
      }
    : null;

  return {
    id: row.id,
    email: row.email,
    name: row.name || "",
    isActive: Boolean(row.is_active),
    isSuperAdmin: Boolean(row.is_super_admin),
    roleId: row.role_id || null,
    role,
    lastLoginAt: row.last_login_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function GET() {
  const { errorResponse } = await requirePermission("roles_permissions", "view");
  if (errorResponse) return errorResponse;

  try {
    await ensureRbacBootstrapped();

    const res = await query(
      `SELECT
         u.id,
         u.email,
         u.name,
         u.is_active,
         u.is_super_admin,
         u.role_id,
         u.last_login_at,
         u.created_at,
         u.updated_at,
         r.id AS resolved_role_id,
         r.name AS role_name,
         r.slug AS role_slug,
         r.is_active AS role_is_active,
         r.is_super_admin AS role_is_super_admin
       FROM admin_users u
       LEFT JOIN roles r ON r.id = u.role_id
       ORDER BY u.is_super_admin DESC, u.created_at ASC`
    );

    return NextResponse.json({
      users: res.rows.map(mapUserRow),
    });
  } catch (error) {
    console.error("Failed to list admin users:", error);
    return NextResponse.json(
      { error: "Failed to load admin users." },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  const { adminContext, errorResponse } = await requirePermission(
    "roles_permissions",
    "create"
  );
  if (errorResponse) return errorResponse;

  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const name = String(body?.name || "").trim();
    const password = String(body?.password || "");
    const roleId = body?.roleId ? String(body.roleId).trim() : null;
    const isActive = body?.isActive === undefined ? true : Boolean(body.isActive);

    if (!email || !email.includes("@")) {
      return NextResponse.json(
        { error: "A valid email address is required." },
        { status: 400 }
      );
    }
    if (!name) {
      return NextResponse.json(
        { error: "Full name is required." },
        { status: 400 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { error: "Password must be at least 8 characters long." },
        { status: 400 }
      );
    }

    const passwordHash = hashPassword(password);

    const outcome = await withTransaction(async (client) => {
      const existingRes = await client.query(
        `SELECT id FROM admin_users WHERE LOWER(email) = $1 LIMIT 1`,
        [email]
      );
      if (existingRes.rowCount > 0) {
        return { conflict: true };
      }

      let assignedRole = null;
      let assignSuperAdmin = false;

      if (roleId) {
        const roleRes = await client.query(
          `SELECT id, name, slug, is_active, is_super_admin FROM roles WHERE id = $1 LIMIT 1`,
          [roleId]
        );
        if (roleRes.rowCount === 0) {
          return { invalidRole: "Selected role does not exist." };
        }
        assignedRole = roleRes.rows[0];
        if (!assignedRole.is_active) {
          return {
            invalidRole: "Cannot assign an inactive role to an admin user.",
          };
        }
        if (
          assignedRole.is_super_admin ||
          assignedRole.id === SUPER_ADMIN_ROLE_ID
        ) {
          if (!adminContext.isSuperAdmin) {
            return {
              forbiddenSuperAssign:
                "Only a Super Admin can assign the Super Admin role.",
            };
          }
          assignSuperAdmin = true;
        }
      }

      const insertRes = await client.query(
        `INSERT INTO admin_users (email, password_hash, name, is_active, is_super_admin, role_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id, email, name, is_active, is_super_admin, role_id, last_login_at, created_at, updated_at`,
        [email, passwordHash, name, isActive, assignSuperAdmin, roleId]
      );
      const user = insertRes.rows[0];

      await recordAuditLog(client, {
        actor: adminContext,
        moduleKey: "roles_permissions",
        action: "create",
        targetType: "admin_user",
        targetId: user.id,
        targetLabel: user.email,
        previousValue: null,
        newValue: {
          email: user.email,
          name: user.name,
          isActive: Boolean(user.is_active),
          isSuperAdmin: Boolean(user.is_super_admin),
          roleId: user.role_id,
          roleName: assignedRole?.name || null,
        },
      });

      return {
        user: {
          id: user.id,
          email: user.email,
          name: user.name || "",
          isActive: Boolean(user.is_active),
          isSuperAdmin: Boolean(user.is_super_admin),
          roleId: user.role_id || null,
          role: assignedRole
            ? {
                id: assignedRole.id,
                name: assignedRole.name,
                slug: assignedRole.slug,
                isActive: Boolean(assignedRole.is_active),
                isSuperAdmin: Boolean(assignedRole.is_super_admin),
              }
            : null,
          lastLoginAt: null,
          createdAt: user.created_at,
          updatedAt: user.updated_at,
        },
      };
    });

    if (outcome?.conflict) {
      return NextResponse.json(
        { error: `An admin user with email "${email}" already exists.` },
        { status: 409 }
      );
    }
    if (outcome?.invalidRole) {
      return NextResponse.json({ error: outcome.invalidRole }, { status: 400 });
    }
    if (outcome?.forbiddenSuperAssign) {
      return NextResponse.json(
        { error: outcome.forbiddenSuperAssign },
        { status: 403 }
      );
    }

    return NextResponse.json(
      { user: outcome.user, message: "Admin user created successfully." },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create admin user:", error);
    return NextResponse.json(
      { error: "Failed to create admin user." },
      { status: 500 }
    );
  }
}
