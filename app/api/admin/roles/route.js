import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { requirePermission } from "@/lib/auth";
import { withTransaction } from "@/lib/db";
import { normalizePermissionsMap } from "@/lib/permissions";
import {
  generateUniqueRoleSlug,
  listRolesWithPermissions,
  replaceRolePermissions,
} from "@/lib/rbac";

export async function GET() {
  const { errorResponse } = await requirePermission("roles_permissions", "view");
  if (errorResponse) return errorResponse;

  try {
    const roles = await listRolesWithPermissions();
    return NextResponse.json({ roles });
  } catch (error) {
    console.error("Failed to list roles:", error);
    return NextResponse.json({ error: "Failed to load roles." }, { status: 500 });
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
    const name = String(body?.name || "").trim();
    const description = String(body?.description || "").trim();
    const isActive = body?.isActive === undefined ? true : Boolean(body.isActive);
    const permissions = normalizePermissionsMap(body?.permissions || {});

    if (!name) {
      return NextResponse.json(
        { error: "Role name is required." },
        { status: 400 }
      );
    }

    const createdRole = await withTransaction(async (client) => {
      const existingRes = await client.query(
        `SELECT id FROM roles WHERE LOWER(BTRIM(name)) = LOWER(BTRIM($1)) LIMIT 1`,
        [name]
      );
      if (existingRes.rowCount > 0) {
        return { conflict: true };
      }

      const slug = await generateUniqueRoleSlug(client, name);
      const insertRes = await client.query(
        `INSERT INTO roles (name, slug, description, is_system, is_super_admin, is_active)
         VALUES ($1, $2, $3, FALSE, FALSE, $4)
         RETURNING id, name, slug, description, is_system, is_super_admin, is_active, created_at, updated_at`,
        [name, slug, description, isActive]
      );

      const role = insertRes.rows[0];
      const savedPermissions = await replaceRolePermissions(
        client,
        role.id,
        permissions
      );

      await recordAuditLog(client, {
        actor: adminContext,
        moduleKey: "roles_permissions",
        action: "create",
        targetType: "role",
        targetId: role.id,
        targetLabel: role.name,
        previousValue: null,
        newValue: {
          name: role.name,
          description: role.description,
          isActive: role.is_active,
          permissions: savedPermissions,
        },
      });

      return {
        role: {
          id: role.id,
          name: role.name,
          slug: role.slug,
          description: role.description || "",
          isSystem: Boolean(role.is_system),
          isSuperAdmin: Boolean(role.is_super_admin),
          isActive: Boolean(role.is_active),
          assignedUsersCount: 0,
          permissions: savedPermissions,
          createdAt: role.created_at,
          updatedAt: role.updated_at,
        },
      };
    });

    if (createdRole?.conflict) {
      return NextResponse.json(
        { error: `A role named "${name}" already exists.` },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { role: createdRole.role, message: "Role created successfully." },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create role:", error);
    return NextResponse.json(
      { error: "Failed to create role." },
      { status: 500 }
    );
  }
}
