"use client";

import { useMemo, useState } from "react";
import {
  UserPlus,
  Search,
  ShieldCheck,
  UserCog,
  Power,
  AlertCircle,
  X,
  Lock,
} from "lucide-react";

function formatDateTime(val) {
  if (!val) return "Never";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "Never";
  return d.toLocaleString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AdminUsersTab({
  users,
  roles,
  currentUserId,
  currentUserIsSuperAdmin,
  loading,
  canCreate,
  canManage,
  onCreateUser,
  onUpdateUser,
}) {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // Add user modal state
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newRoleId, setNewRoleId] = useState("");
  const [createError, setCreateError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Assign role modal state
  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const [assignError, setAssignError] = useState("");

  const activeAssignableRoles = useMemo(
    () =>
      roles.filter(
        (r) => r.isActive && (!r.isSuperAdmin || currentUserIsSuperAdmin)
      ),
    [roles, currentUserIsSuperAdmin]
  );

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter === "unassigned" && (u.roleId || u.isSuperAdmin)) return false;
      if (roleFilter !== "all" && roleFilter !== "unassigned" && u.roleId !== roleFilter) {
        return false;
      }
      if (!q) return true;
      return (
        u.email.toLowerCase().includes(q) ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.role?.name || "").toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  async function handleCreateSubmit(e) {
    e.preventDefault();
    setCreateError("");
    if (!newName.trim() || !newEmail.trim() || newPassword.length < 8) {
      setCreateError(
        "Name, valid email, and a password of at least 8 characters are required."
      );
      return;
    }

    try {
      setSubmitting(true);
      await onCreateUser({
        name: newName.trim(),
        email: newEmail.trim().toLowerCase(),
        password: newPassword,
        roleId: newRoleId || null,
      });
      setCreateModalOpen(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewRoleId("");
    } catch (err) {
      setCreateError(err.message || "Failed to create admin user.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAssignSubmit(e) {
    e.preventDefault();
    if (!assignTarget) return;
    setAssignError("");

    try {
      setSubmitting(true);
      await onUpdateUser(assignTarget.id, {
        roleId: selectedRoleId || null,
      });
      setAssignTarget(null);
    } catch (err) {
      setAssignError(err.message || "Failed to update user role.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white border border-gray-200 rounded-xl p-4">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name, email, or role..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
            />
          </div>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
            aria-label="Filter users by assigned role"
          >
            <option value="all">All Roles</option>
            <option value="unassigned">Unassigned Only</option>
            {roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
                {!r.isActive ? " (Inactive)" : ""}
              </option>
            ))}
          </select>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={() => {
              setCreateError("");
              setCreateModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 bg-[#1C4672] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-[#16385B] transition"
          >
            <UserPlus size={16} />
            Add Admin User
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading administrators...
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-500">
            No administrator accounts match your filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Administrator</th>
                  <th className="px-4 py-3 font-semibold">Email</th>
                  <th className="px-4 py-3 font-semibold">Assigned Role</th>
                  <th className="px-4 py-3 font-semibold">Account Status</th>
                  <th className="px-4 py-3 font-semibold">Last Login</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filteredUsers.map((u) => {
                  const isSelf = u.id === currentUserId;
                  const roleIsInactive = u.role && !u.role.isActive;
                  const isUnassigned = !u.isSuperAdmin && !u.role;

                  return (
                    <tr key={u.id} className="hover:bg-gray-50/70 transition">
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">
                            {u.name || "Liquido Admin"}
                          </span>
                          {isSelf && (
                            <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-blue-700">
                              You
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-gray-700 text-xs">
                        {u.email}
                      </td>
                      <td className="px-4 py-3.5">
                        {u.isSuperAdmin ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#1C4672] text-white">
                            <ShieldCheck size={12} />
                            {u.role?.name || "Super Admin"}
                          </span>
                        ) : isUnassigned ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800">
                            <AlertCircle size={12} />
                            Unassigned
                          </span>
                        ) : (
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                              roleIsInactive
                                ? "bg-red-50 text-red-700 border border-red-200"
                                : "bg-blue-50 text-[#1C4672]"
                            }`}
                          >
                            {u.role.name}
                            {roleIsInactive ? " (Inactive Role)" : ""}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            u.isActive
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {u.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-gray-600 whitespace-nowrap">
                        {formatDateTime(u.lastLoginAt)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {u.isSuperAdmin ? (
                            <span
                              title="Super Admin privileges are protected"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-gray-500 bg-gray-100 rounded-lg"
                            >
                              <Lock size={12} />
                              Protected
                            </span>
                          ) : (
                            canManage && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setAssignError("");
                                    setAssignTarget(u);
                                    setSelectedRoleId(u.roleId || "");
                                  }}
                                  title="Assign / Change Role"
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#1C4672] bg-blue-50 hover:bg-blue-100 transition"
                                >
                                  <UserCog size={14} />
                                  Assign Role
                                </button>
                                {!isSelf && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateUser(u.id, { isActive: !u.isActive })
                                    }
                                    title={
                                      u.isActive
                                        ? "Deactivate User"
                                        : "Activate User"
                                    }
                                    className={`p-1.5 rounded-lg transition ${
                                      u.isActive
                                        ? "text-amber-600 hover:bg-amber-50"
                                        : "text-green-600 hover:bg-green-50"
                                    }`}
                                  >
                                    <Power size={16} />
                                  </button>
                                )}
                              </>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Admin User Modal */}
      {createModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-[#1C4672] text-white">
              <h3 className="text-base font-semibold">Add Admin User</h3>
              <button
                type="button"
                onClick={() => setCreateModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-5 space-y-4">
              {createError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {createError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Adaora Operations"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="user@liquido.com"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Initial Password <span className="text-red-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Assign Active Role
                </label>
                <select
                  value={newRoleId}
                  onChange={(e) => setNewRoleId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
                >
                  <option value="">Unassigned (No Permissions Yet)</option>
                  {activeAssignableRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-500 mt-1">
                  Only active roles can be assigned to users.
                </p>
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1C4672] rounded-xl hover:bg-[#16385B] disabled:opacity-60"
                >
                  {submitting ? "Creating..." : "Create User"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign / Change Role Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 bg-[#1C4672] text-white">
              <div>
                <h3 className="text-base font-semibold">Assign / Change Role</h3>
                <p className="text-xs text-blue-100">{assignTarget.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="p-1 rounded-lg hover:bg-white/15"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAssignSubmit} className="p-5 space-y-4">
              {assignError && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                  {assignError}
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Select Role
                </label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
                >
                  <option value="">Unassigned (Revoke Role Access)</option>
                  {activeAssignableRoles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-500 mt-1.5">
                  Changing a role updates access immediately without creating a new user
                  account or altering historical audit logs. Inactive roles are excluded.
                </p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAssignTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#1C4672] rounded-xl hover:bg-[#16385B] disabled:opacity-60"
                >
                  {submitting ? "Updating..." : "Save Role Assignment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
