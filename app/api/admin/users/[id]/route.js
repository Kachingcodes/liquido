import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { hashPassword, requirePermission } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { SUPER_ADMIN_ROLE_ID } from "@/lib/permissions";

export async function PATCH(req, context) {
  const { id } = await context.params;
  const body = await req.json();

  const editsProfile =
    body?.name !== undefined || body?.password !== undefined;
  const managesAccess =
    body?.roleId !== undefined || body?.isActive !== undefined;

  const { adminContext, errorResponse } = await requirePermission(
    "roles_permissions",
    managesAccess ? "manage" : "edit"
  );
  if (errorResponse) return errorResponse;

  if (editsProfile && managesAccess) {
    const editCheck = await requirePermission("roles_permissions", "edit");
    if (editCheck.errorResponse) return editCheck.errorResponse;
  }

  try {
    const outcome = await withTransaction(async (client) => {
      const existingRes = await client.query(
        `SELECT
           u.id,
           u.email,
           u.name,
           u.is_active,
           u.is_super_admin,
           u.role_id,
           u.password_hash,
           r.name AS current_role_name
         FROM admin_users u
         LEFT JOIN roles r ON r.id = u.role_id
         WHERE u.id = $1
         FOR UPDATE OF u`,
        [id]
      );

      if (existingRes.rowCount === 0) {
        return { notFound: true };
      }

      const existing = existingRes.rows[0];

      // Protect Super Admin accounts from non-Super-Admin users and self-lockout
      if (existing.is_super_admin && !adminContext.isSuperAdmin) {
        return {
          forbidden:
            "Super Admin accounts cannot be altered by non-Super-Admin users.",
        };
      }

      if (
        body?.isActive === false &&
        existing.id === adminContext.id
      ) {
        return {
          badRequest: "You cannot deactivate your own currently signed-in account.",
        };
      }

      let nextRoleId =
        body?.roleId !== undefined
          ? body.roleId
            ? String(body.roleId).trim()
            : null
          : existing.role_id;
      let nextIsSuperAdmin = Boolean(existing.is_super_admin);
      let nextRoleRow = null;

      if (body?.roleId !== undefined) {
        if (existing.is_super_admin && nextRoleId !== SUPER_ADMIN_ROLE_ID) {
          return {
            forbidden:
              "Super Admin privileges cannot be stripped or restricted through role reassignment.",
          };
        }

        if (nextRoleId) {
          const roleRes = await client.query(
            `SELECT id, name, slug, is_active, is_super_admin
             FROM roles
             WHERE id = $1
             LIMIT 1`,
            [nextRoleId]
          );
          if (roleRes.rowCount === 0) {
            return { badRequest: "Selected role does not exist." };
          }
          nextRoleRow = roleRes.rows[0];
          if (!nextRoleRow.is_active) {
            return {
              badRequest: "Cannot assign an inactive role to an admin user.",
            };
          }
          if (
            nextRoleRow.is_super_admin ||
            nextRoleRow.id === SUPER_ADMIN_ROLE_ID
          ) {
            if (!adminContext.isSuperAdmin) {
              return {
                forbidden: "Only a Super Admin can assign the Super Admin role.",
              };
            }
            nextIsSuperAdmin = true;
          } else {
            nextIsSuperAdmin = false;
          }
        }
      } else if (nextRoleId) {
        const roleRes = await client.query(
          `SELECT id, name, slug, is_active, is_super_admin
           FROM roles
           WHERE id = $1
           LIMIT 1`,
          [nextRoleId]
        );
        if (roleRes.rowCount > 0) {
          nextRoleRow = roleRes.rows[0];
        }
      }

      const nextIsActive =
        body?.isActive !== undefined
          ? Boolean(body.isActive)
          : Boolean(existing.is_active);

      if (existing.is_super_admin && !nextIsActive) {
        const superCountRes = await client.query(
          `SELECT COUNT(*)::int AS count
           FROM admin_users
           WHERE is_super_admin = TRUE AND is_active = TRUE AND id <> $1`,
          [id]
        );
        if ((superCountRes.rows[0]?.count ?? 0) === 0) {
          return {
            forbidden: "Cannot deactivate the last active Super Admin user.",
          };
        }
      }

      const nextName =
        body?.name !== undefined ? String(body.name).trim() : existing.name;
      if (!nextName) {
        return { badRequest: "Admin user name cannot be empty." };
      }

      let nextPasswordHash = existing.password_hash;
      if (body?.password !== undefined && String(body.password) !== "") {
        if (String(body.password).length < 8) {
          return {
            badRequest: "Password must be at least 8 characters long.",
          };
        }
        nextPasswordHash = hashPassword(String(body.password));
      }

      const updateRes = await client.query(
        `UPDATE admin_users
         SET name = $1,
             password_hash = $2,
             is_active = $3,
             is_super_admin = $4,
             role_id = $5,
             updated_at = NOW()
         WHERE id = $6
         RETURNING id, email, name, is_active, is_super_admin, role_id, last_login_at, created_at, updated_at`,
        [
          nextName,
          nextPasswordHash,
          nextIsActive,
          nextIsSuperAdmin,
          nextRoleId,
          id,
        ]
      );
      const updated = updateRes.rows[0];

      const roleChanged = (existing.role_id || null) !== (updated.role_id || null);
      const statusChanged =
        Boolean(existing.is_active) !== Boolean(updated.is_active);

      let auditAction = "update";
      if (roleChanged) {
        auditAction = "assign_role";
      } else if (statusChanged) {
        auditAction = updated.is_active ? "activate" : "deactivate";
      }

      await recordAuditLog(client, {
        actor: adminContext,
        moduleKey: "roles_permissions",
        action: auditAction,
        targetType: "admin_user",
        targetId: updated.id,
        targetLabel: updated.email,
        previousValue: {
          name: existing.name || "",
          isActive: Boolean(existing.is_active),
          isSuperAdmin: Boolean(existing.is_super_admin),
          roleId: existing.role_id || null,
          roleName: existing.current_role_name || null,
        },
        newValue: {
          name: updated.name || "",
          isActive: Boolean(updated.is_active),
          isSuperAdmin: Boolean(updated.is_super_admin),
          roleId: updated.role_id || null,
          roleName: nextRoleRow?.name || null,
        },
      });

      return {
        user: {
          id: updated.id,
          email: updated.email,
          name: updated.name || "",
          isActive: Boolean(updated.is_active),
          isSuperAdmin: Boolean(updated.is_super_admin),
          roleId: updated.role_id || null,
          role: nextRoleRow
            ? {
                id: nextRoleRow.id,
                name: nextRoleRow.name,
                slug: nextRoleRow.slug,
                isActive: Boolean(nextRoleRow.is_active),
                isSuperAdmin: Boolean(nextRoleRow.is_super_admin),
              }
            : null,
          lastLoginAt: updated.last_login_at || null,
          createdAt: updated.created_at,
          updatedAt: updated.updated_at,
        },
      };
    });

    if (outcome?.notFound) {
      return NextResponse.json(
        { error: "Admin user not found." },
        { status: 404 }
      );
    }
    if (outcome?.forbidden) {
      return NextResponse.json({ error: outcome.forbidden }, { status: 403 });
    }
    if (outcome?.badRequest) {
      return NextResponse.json({ error: outcome.badRequest }, { status: 400 });
    }

    return NextResponse.json({
      user: outcome.user,
      message: "Admin user updated successfully.",
    });
  } catch (error) {
    console.error("Failed to update admin user:", error);
    return NextResponse.json(
      { error: "Failed to update admin user." },
      { status: 500 }
    );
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
        `SELECT id, email, name, is_active, is_super_admin, role_id
         FROM admin_users
         WHERE id = $1
         FOR UPDATE`,
        [id]
      );
      if (existingRes.rowCount === 0) return { notFound: true };
      const existing = existingRes.rows[0];

      if (existing.is_super_admin) {
        return { forbidden: "Super Admin users cannot be deleted." };
      }
      if (existing.id === adminContext.id) {
        return { badRequest: "You cannot delete your own account." };
      }

      await client.query(`DELETE FROM admin_users WHERE id = $1`, [id]);

      await recordAuditLog(client, {
        actor: adminContext,
        moduleKey: "roles_permissions",
        action: "delete",
        targetType: "admin_user",
        targetId: existing.id,
        targetLabel: existing.email,
        previousValue: {
          email: existing.email,
          name: existing.name || "",
          isActive: Boolean(existing.is_active),
          roleId: existing.role_id || null,
        },
        newValue: null,
      });

      return { deleted: true };
    });

    if (outcome?.notFound) {
      return NextResponse.json(
        { error: "Admin user not found." },
        { status: 404 }
      );
    }
    if (outcome?.forbidden) {
      return NextResponse.json({ error: outcome.forbidden }, { status: 403 });
    }
    if (outcome?.badRequest) {
      return NextResponse.json({ error: outcome.badRequest }, { status: 400 });
    }

    return NextResponse.json({ message: "Admin user removed successfully." });
  } catch (error) {
    console.error("Failed to delete admin user:", error);
    return NextResponse.json(
      { error: "Failed to delete admin user." },
      { status: 500 }
    );
  }
}
