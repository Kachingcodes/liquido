"use client";

import { useCallback, useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ShieldCheck, Users, History, Lock } from "lucide-react";
import { Quicksand } from "next/font/google";
import { useAdminAuth } from "../context/AdminAuthContext";
import { RequirePagePermission } from "../components/AccessGuard";
import RolesOverviewTab from "./components/RolesOverviewTab";
import RoleFormModal from "./components/RoleFormModal";
import RoleDetailsModal from "./components/RoleDetailsModal";
import AdminUsersTab from "./components/AdminUsersTab";
import AuditTrailTab from "./components/AuditTrailTab";

const quick = Quicksand({ subsets: ["latin"], weight: ["600", "700"] });

function RolesPageContent() {
  const { user, isSuperAdmin, can, refreshPermissions } = useAdminAuth();

  const canViewRoles = can("roles_permissions", "view");
  const canCreateRole = can("roles_permissions", "create");
  const canEditRole = can("roles_permissions", "edit");
  const canManageRole = can("roles_permissions", "manage");
  const canDeleteRole = can("roles_permissions", "delete");
  const canViewAudit = can("audit_logs", "view");
  const canExportAudit = can("audit_logs", "export");

  const defaultTab = canViewRoles ? "roles" : "audit";
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [auditRefreshCount, setAuditRefreshCount] = useState(0);

  // Modals
  const [roleFormOpen, setRoleFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [editFocusSection, setEditFocusSection] = useState("details");
  const [savingRole, setSavingRole] = useState(false);
  const [viewingRole, setViewingRole] = useState(null);

  const loadRbacData = useCallback(async () => {
    if (!canViewRoles) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [rolesRes, usersRes] = await Promise.all([
        fetch("/api/admin/roles", { cache: "no-store" }),
        fetch("/api/admin/users", { cache: "no-store" }),
      ]);
      if (rolesRes.ok) {
        const rolesData = await rolesRes.json();
        setRoles(rolesData.roles || []);
      }
      if (usersRes.ok) {
        const usersData = await usersRes.json();
        setUsers(usersData.users || []);
      }
    } catch (err) {
      console.error("Failed to fetch RBAC data:", err);
      toast.error("Failed to load roles and administrators.");
    } finally {
      setLoading(false);
    }
  }, [canViewRoles]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const paramTab = new URLSearchParams(window.location.search).get("tab");
      if (paramTab === "audit" && canViewAudit) setActiveTab("audit");
      else if (paramTab === "users" && canViewRoles) setActiveTab("users");
    }
  }, [canViewAudit, canViewRoles]);

  useEffect(() => {
    loadRbacData();
  }, [loadRbacData]);

  async function handleSaveRole(payload) {
    try {
      setSavingRole(true);
      const isEdit = Boolean(editingRole);
      const endpoint = isEdit
        ? `/api/admin/roles/${editingRole.id}`
        : "/api/admin/roles";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Failed to save role.");
        return;
      }

      toast.success(
        isEdit ? "Role & permissions updated." : "New role created successfully."
      );
      setRoleFormOpen(false);
      setEditingRole(null);
      await loadRbacData();
      await refreshPermissions({ silent: true });
      setAuditRefreshCount((c) => c + 1);
    } catch (err) {
      console.error("Save role failed:", err);
      toast.error("An error occurred while saving the role.");
    } finally {
      setSavingRole(false);
    }
  }

  async function handleToggleRoleStatus(role) {
    if (role.isSuperAdmin) return;
    const nextActive = !role.isActive;
    if (
      !nextActive &&
      role.assignedUsersCount > 0 &&
      !window.confirm(
        `Deactivating "${role.name}" will immediately revoke module access for ${role.assignedUsersCount} assigned user(s). Continue?`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/roles/${role.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Failed to change role status.");
        return;
      }
      toast.success(
        `Role "${role.name}" ${nextActive ? "activated" : "deactivated"}.`
      );
      await loadRbacData();
      await refreshPermissions({ silent: true });
      setAuditRefreshCount((c) => c + 1);
    } catch {
      toast.error("Unable to update role status.");
    }
  }

  async function handleDeleteRole(role) {
    if (
      !window.confirm(
        `Permanently delete custom role "${role.name}"? This action is logged.`
      )
    ) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/roles/${role.id}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast.error(data.error || "Failed to delete role.");
        return;
      }
      toast.success(`Role "${role.name}" deleted.`);
      await loadRbacData();
      setAuditRefreshCount((c) => c + 1);
    } catch {
      toast.error("Unable to delete role.");
    }
  }

  async function handleCreateUser(payload) {
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || "Failed to create admin user.");
    }
    toast.success("Admin user created.");
    await loadRbacData();
    setAuditRefreshCount((c) => c + 1);
  }

  async function handleUpdateUser(userId, payload) {
    const res = await fetch(`/api/admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      toast.error(data.error || "Failed to update user.");
      throw new Error(data.error || "Failed to update user.");
    }
    toast.success("Administrator account updated.");
    await loadRbacData();
    await refreshPermissions({ silent: true });
    setAuditRefreshCount((c) => c + 1);
  }

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className={`${quick.className} text-2xl font-bold text-[#1C4672]`}>
              Roles & Permissions
            </h1>
            {isSuperAdmin && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#1C4672] text-white">
                <Lock size={12} />
                Super Admin Control
              </span>
            )}
          </div>
          <p className="text-sm text-gray-600 mt-1">
            Define custom administrative roles, assign granular page and action
            permissions, manage admin accounts, and inspect the security audit trail.
          </p>
        </div>

        {/* Summary Chips */}
        <div className="flex flex-wrap gap-2.5 text-xs">
          {canViewRoles && (
            <>
              <div className="px-3.5 py-2 rounded-xl bg-blue-50 text-[#1C4672] font-medium">
                {roles.length} Role{roles.length === 1 ? "" : "s"}
              </div>
              <div className="px-3.5 py-2 rounded-xl bg-gray-100 text-gray-700 font-medium">
                {users.length} Admin User{users.length === 1 ? "" : "s"}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-gray-200 pb-2">
        {canViewRoles && (
          <>
            <button
              type="button"
              onClick={() => setActiveTab("roles")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
                activeTab === "roles"
                  ? "bg-[#1C4672] text-white shadow-sm"
                  : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
              }`}
            >
              <ShieldCheck size={16} />
              Roles Overview
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("users")}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
                activeTab === "users"
                  ? "bg-[#1C4672] text-white shadow-sm"
                  : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
              }`}
            >
              <Users size={16} />
              Admin Users & Roles
            </button>
          </>
        )}

        {canViewAudit && (
          <button
            type="button"
            onClick={() => setActiveTab("audit")}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition ${
              activeTab === "audit"
                ? "bg-[#1C4672] text-white shadow-sm"
                : "bg-white text-gray-700 hover:bg-gray-100 border border-gray-200"
            }`}
          >
            <History size={16} />
            Audit Trail
          </button>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === "roles" && canViewRoles && (
        <RolesOverviewTab
          roles={roles}
          loading={loading}
          canCreate={canCreateRole}
          canEdit={canEditRole}
          canManage={canManageRole}
          canDelete={canDeleteRole}
          onCreateRole={() => {
            setEditingRole(null);
            setEditFocusSection("details");
            setRoleFormOpen(true);
          }}
          onViewRole={(role) => setViewingRole(role)}
          onEditRole={(role, section) => {
            setEditingRole(role);
            setEditFocusSection(section || "details");
            setRoleFormOpen(true);
          }}
          onToggleRoleStatus={handleToggleRoleStatus}
          onDeleteRole={handleDeleteRole}
        />
      )}

      {activeTab === "users" && canViewRoles && (
        <AdminUsersTab
          users={users}
          roles={roles}
          currentUserId={user?.id}
          currentUserIsSuperAdmin={isSuperAdmin}
          loading={loading}
          canCreate={canCreateRole}
          canManage={canManageRole}
          onCreateUser={handleCreateUser}
          onUpdateUser={handleUpdateUser}
        />
      )}

      {activeTab === "audit" && canViewAudit && (
        <AuditTrailTab
          canExport={canExportAudit}
          refreshTrigger={auditRefreshCount}
        />
      )}

      {/* Modals */}
      {roleFormOpen && (
        <RoleFormModal
          key={editingRole?.id || "new-role"}
          isOpen={roleFormOpen}
          initialRole={editingRole}
          focusSection={editFocusSection}
          saving={savingRole}
          onClose={() => {
            setRoleFormOpen(false);
            setEditingRole(null);
          }}
          onSubmit={handleSaveRole}
        />
      )}

      <RoleDetailsModal
        roleSummary={viewingRole}
        canEdit={canEditRole}
        onClose={() => setViewingRole(null)}
        onEditRole={(role, section) => {
          setEditingRole(role);
          setEditFocusSection(section || "permissions");
          setRoleFormOpen(true);
        }}
      />
    </div>
  );
}

export default function RolesPage() {
  return (
    <RequirePagePermission
      checks={[
        ["roles_permissions", "view"],
        ["audit_logs", "view"],
      ]}
      moduleLabel="Roles & Permissions"
    >
      <RolesPageContent />
    </RequirePagePermission>
  );
}
