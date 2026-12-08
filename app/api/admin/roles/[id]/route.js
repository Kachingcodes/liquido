import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { query, withTransaction } from "@/lib/db";
import {
  SUPER_ADMIN_ROLE_ID,
  buildFullPermissionsMap,
  normalizePermissionsMap,
} from "@/lib/permissions";
import {
  ensureRbacBootstrapped,
  generateUniqueRoleSlug,
  replaceRolePermissions,
} from "@/lib/rbac";

export async function GET(_req, context) {
  const { errorResponse } = await requirePermission("roles_permissions", "view");
  if (errorResponse) return errorResponse;

  try {
    await ensureRbacBootstrapped();
    const { id } = await context.params;

    const roleRes = await query(
      `SELECT id, name, slug, description, is_system, is_super_admin, is_active, created_at, updated_at
       FROM roles
       WHERE id = $1
       LIMIT 1`,
      [id]
    );

    if (roleRes.rowCount === 0) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }

    const row = roleRes.rows[0];
    const permsRes = await query(
      `SELECT module_key, action_key FROM role_permissions WHERE role_id = $1`,
      [id]
    );
    const usersRes = await query(
      `SELECT id, email, name, is_active, is_super_admin, last_login_at, created_at
       FROM admin_users
       WHERE role_id = $1
       ORDER BY created_at ASC`,
      [id]
    );

    return NextResponse.json({
      role: {
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.description || "",
        isSystem: Boolean(row.is_system),
        isSuperAdmin: Boolean(row.is_super_admin),
        isActive: Boolean(row.is_active),
        assignedUsersCount: usersRes.rowCount,
        permissions: row.is_super_admin
          ? buildFullPermissionsMap()
          : normalizePermissionsMap(permsRes.rows),
        assignedUsers: usersRes.rows.map((u) => ({
          id: u.id,
          email: u.email,
          name: u.name || "",
          isActive: Boolean(u.is_active),
          isSuperAdmin: Boolean(u.is_super_admin),
          lastLoginAt: u.last_login_at,
          createdAt: u.created_at,
        })),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
      },
    });
  } catch (error) {
    console.error("Failed to fetch role details:", error);
    return NextResponse.json({ error: "Failed to load role." }, { status: 500 });
  }
}

export async function PATCH(req, context) {
  const { id } = await context.params;
  const body = await req.json();

  const editsStructure =
    body?.name !== undefined ||
    body?.description !== undefined ||
    body?.permissions !== undefined;
  const editsStatus = body?.isActive !== undefined;

  const { adminContext, errorResponse } = await requirePermission(
    "roles_permissions",
    editsStructure ? "edit" : "manage"
  );
  if (errorResponse) return errorResponse;

  if (editsStructure && editsStatus) {
    // Also verify manage permission if toggling status simultaneously.
    const manageCheck = await requirePermission("roles_permissions", "manage");
    if (manageCheck.errorResponse) return manageCheck.errorResponse;
  }

  try {
    const result = await withTransaction(async (client) => {
      const existingRes = await client.query(
        `SELECT id, name, slug, description, is_system, is_super_admin, is_active, created_at, updated_at
         FROM roles
         WHERE id = $1
         FOR UPDATE`,
        [id]
      );

      if (existingRes.rowCount === 0) {
        return { notFound: true };
      }

      const existing = existingRes.rows[0];
      if (existing.is_super_admin || existing.id === SUPER_ADMIN_ROLE_ID) {
        return { protectedSuperAdmin: true };
      }

      const prevPermsRes = await client.query(
        `SELECT module_key, action_key FROM role_permissions WHERE role_id = $1`,
        [id]
      );
      const prevPermissions = normalizePermissionsMap(prevPermsRes.rows);

      const nextName =
        body?.name !== undefined ? String(body.name).trim() : existing.name;
      if (!nextName) {
        return { invalidName: true };
      }

      if (nextName.toLowerCase() !== existing.name.toLowerCase()) {
        const dupRes = await client.query(
          `SELECT id FROM roles
           WHERE LOWER(BTRIM(name)) = LOWER(BTRIM($1))
             AND id <> $2
           LIMIT 1`,
          [nextName, id]
        );
        if (dupRes.rowCount > 0) {
          return { conflict: nextName };
        }
      }

      const nextDescription =
        body?.description !== undefined
          ? String(body.description).trim()
          : existing.description || "";
      const nextIsActive =
        body?.isActive !== undefined ? Boolean(body.isActive) : Boolean(existing.is_active);
      const nextSlug =
        nextName !== existing.name
          ? await generateUniqueRoleSlug(client, nextName, id)
          : existing.slug;

      const updatedRes = await client.query(
        `UPDATE roles
         SET name = $1,
             slug = $2,
             description = $3,
             is_active = $4,
             updated_at = NOW()
         WHERE id = $5
         RETURNING id, name, slug, description, is_system, is_super_admin, is_active, created_at, updated_at`,
        [nextName, nextSlug, nextDescription, nextIsActive, id]
      );
      const updated = updatedRes.rows[0];

      const nextPermissions =
        body?.permissions !== undefined
          ? await replaceRolePermissions(client, id, body.permissions)
          : prevPermissions;

      const countRes = await client.query(
        `SELECT COUNT(*)::int AS count FROM admin_users WHERE role_id = $1`,
        [id]
      );

      let auditAction = "update";
      if (!editsStructure && editsStatus && nextIsActive !== existing.is_active) {
        auditAction = nextIsActive ? "activate" : "deactivate";
      }

      await recordAuditLog(client, {
        actor: adminContext,
        moduleKey: "roles_permissions",
        action: auditAction,
        targetType: "role",
        targetId: updated.id,
        targetLabel: updated.name,
        previousValue: {
          name: existing.name,
          description: existing.description || "",
          isActive: Boolean(existing.is_active),
          permissions: prevPermissions,
        },
        newValue: {
          name: updated.name,
          description: updated.description || "",
          isActive: Boolean(updated.is_active),
          permissions: nextPermissions,
        },
      });

      return {
        role: {
          id: updated.id,
          name: updated.name,
          slug: updated.slug,
          description: updated.description || "",
          isSystem: Boolean(updated.is_system),
          isSuperAdmin: Boolean(updated.is_super_admin),
          isActive: Boolean(updated.is_active),
          assignedUsersCount: countRes.rows[0]?.count ?? 0,
          permissions: nextPermissions,
          createdAt: updated.created_at,
          updatedAt: updated.updated_at,
        },
      };
    });

    if (result?.notFound) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }
    if (result?.protectedSuperAdmin) {
      return NextResponse.json(
        {
          error:
            "The Super Admin role is protected and cannot be modified or deactivated.",
        },
        { status: 403 }
      );
    }
    if (result?.invalidName) {
      return NextResponse.json(
        { error: "Role name cannot be empty." },
        { status: 400 }
      );
    }
    if (result?.conflict) {
      return NextResponse.json(
        { error: `A role named "${result.conflict}" already exists.` },
        { status: 409 }
      );
    }

    return NextResponse.json({
      role: result.role,
      message: "Role updated successfully.",
    });
  } catch (error) {
    console.error("Failed to update role:", error);
    return NextResponse.json({ error: "Failed to update role." }, { status: 500 });
  }
}

export async function DELETE(_req, context) {
  const { adminContext, errorResponse } = await requirePermission(
    "roles_permissions",
    "delete"
  );
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const outcome = await withTransaction(async (client) => {
      const existingRes = await client.query(
        `SELECT id, name, description, is_system, is_super_admin, is_active
         FROM roles
         WHERE id = $1
         FOR UPDATE`,
        [id]
      );
      if (existingRes.rowCount === 0) return { notFound: true };
      const existing = existingRes.rows[0];

      if (
        existing.is_super_admin ||
        existing.is_system ||
        existing.id === SUPER_ADMIN_ROLE_ID
      ) {
        return { protectedRole: true };
      }

      const assignedRes = await client.query(
        `SELECT COUNT(*)::int AS count FROM admin_users WHERE role_id = $1`,
        [id]
      );
      if ((assignedRes.rows[0]?.count ?? 0) > 0) {
        return { hasAssignedUsers: assignedRes.rows[0].count };
      }

      const prevPermsRes = await client.query(
        `SELECT module_key, action_key FROM role_permissions WHERE role_id = $1`,
        [id]
      );
      const prevPermissions = normalizePermissionsMap(prevPermsRes.rows);

      await client.query(`DELETE FROM roles WHERE id = $1`, [id]);

      await recordAuditLog(client, {
        actor: adminContext,
        moduleKey: "roles_permissions",
        action: "delete",
        targetType: "role",
        targetId: existing.id,
        targetLabel: existing.name,
        previousValue: {
          name: existing.name,
          description: existing.description || "",
          isActive: Boolean(existing.is_active),
          permissions: prevPermissions,
        },
        newValue: null,
      });

      return { deleted: true };
    });

    if (outcome?.notFound) {
      return NextResponse.json({ error: "Role not found." }, { status: 404 });
    }
    if (outcome?.protectedRole) {
      return NextResponse.json(
        { error: "System and Super Admin roles cannot be deleted." },
        { status: 403 }
      );
    }
    if (outcome?.hasAssignedUsers) {
      return NextResponse.json(
        {
          error: `Reassign ${outcome.hasAssignedUsers} assigned user(s) before deleting this role.`,
        },
        { status: 409 }
      );
    }

    return NextResponse.json({ message: "Role deleted successfully." });
  } catch (error) {
    console.error("Failed to delete role:", error);
    return NextResponse.json({ error: "Failed to delete role." }, { status: 500 });
  }
}
