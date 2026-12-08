"use client";

import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  KeyRound,
  Power,
  Trash2,
  ShieldCheck,
  Users,
  Lock,
} from "lucide-react";
import { ADMIN_MODULES, countEnabledPermissions } from "@/lib/permissions";

const TOTAL_AVAILABLE_PERMISSIONS = ADMIN_MODULES.reduce(
  (acc, mod) => acc + mod.actions.length,
  0
);

function formatDate(dateVal) {
  if (!dateVal) return "—";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function RolesOverviewTab({
  roles,
  loading,
  canCreate,
  canEdit,
  canManage,
  canDelete,
  onCreateRole,
  onViewRole,
  onEditRole,
  onToggleRoleStatus,
  onDeleteRole,
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const filteredRoles = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roles.filter((role) => {
      if (statusFilter === "active" && !role.isActive) return false;
      if (statusFilter === "inactive" && role.isActive) return false;
      if (!q) return true;
      return (
        role.name.toLowerCase().includes(q) ||
        (role.description || "").toLowerCase().includes(q)
      );
    });
  }, [roles, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRoles.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const paginatedRoles = filteredRoles.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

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
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search roles by name or description..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
            aria-label="Filter roles by status"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>

        {canCreate && (
          <button
            type="button"
            onClick={onCreateRole}
            className="inline-flex items-center justify-center gap-2 bg-[#1C4672] text-white px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-[#16385B] transition"
          >
            <Plus size={16} />
            Create New Role
          </button>
        )}
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading roles and permissions...
          </div>
        ) : paginatedRoles.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-gray-700">No roles match your filters.</p>
            <p className="text-xs text-gray-500 mt-1">
              Try adjusting your search or create a custom role.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Role Name</th>
                  <th className="px-4 py-3 font-semibold">Description</th>
                  <th className="px-4 py-3 font-semibold text-center">Assigned Users</th>
                  <th className="px-4 py-3 font-semibold">Permissions</th>
                  <th className="px-4 py-3 font-semibold">Date Created</th>
                  <th className="px-4 py-3 font-semibold">Last Modified</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedRoles.map((role) => {
                  const grantedCount = role.isSuperAdmin
                    ? TOTAL_AVAILABLE_PERMISSIONS
                    : countEnabledPermissions(role.permissions);

                  return (
                    <tr key={role.id} className="hover:bg-gray-50/70 transition">
                      <td className="px-4 py-3.5 align-top">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-gray-900">
                            {role.name}
                          </span>
                          {role.isSuperAdmin && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#1C4672]/10 text-[#1C4672]">
                              <ShieldCheck size={12} />
                              Protected
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-gray-600 max-w-xs">
                        <p className="line-clamp-2 text-xs leading-relaxed">
                          {role.description || "No description provided."}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-50 text-blue-700">
                          <Users size={12} />
                          {role.assignedUsersCount}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span className="text-xs font-medium text-gray-700">
                          {role.isSuperAdmin
                            ? "All Modules (Unrestricted)"
                            : `${grantedCount} / ${TOTAL_AVAILABLE_PERMISSIONS} enabled`}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-gray-600 whitespace-nowrap">
                        {formatDate(role.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 align-top text-xs text-gray-600 whitespace-nowrap">
                        {formatDate(role.updatedAt)}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            role.isActive
                              ? "bg-green-100 text-green-800"
                              : "bg-gray-200 text-gray-700"
                          }`}
                        >
                          {role.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 align-top text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onViewRole(role)}
                            title="View Role Details"
                            className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 hover:text-[#1C4672] transition"
                          >
                            <Eye size={16} />
                          </button>

                          {!role.isSuperAdmin ? (
                            <>
                              {canEdit && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onEditRole(role, "details")}
                                    title="Edit Role"
                                    className="p-1.5 rounded-lg text-gray-600 hover:bg-blue-50 hover:text-[#1C4672] transition"
                                  >
                                    <Pencil size={16} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => onEditRole(role, "permissions")}
                                    title="Manage Permissions"
                                    className="p-1.5 rounded-lg text-gray-600 hover:bg-indigo-50 hover:text-indigo-700 transition"
                                  >
                                    <KeyRound size={16} />
                                  </button>
                                </>
                              )}

                              {canManage && (
                                <button
                                  type="button"
                                  onClick={() => onToggleRoleStatus(role)}
                                  title={
                                    role.isActive
                                      ? "Deactivate Role"
                                      : "Activate Role"
                                  }
                                  className={`p-1.5 rounded-lg transition ${
                                    role.isActive
                                      ? "text-amber-600 hover:bg-amber-50"
                                      : "text-green-600 hover:bg-green-50"
                                  }`}
                                >
                                  <Power size={16} />
                                </button>
                              )}

                              {canDelete && role.assignedUsersCount === 0 && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteRole(role)}
                                  title="Delete Role"
                                  className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition"
                                >
                                  <Trash2 size={16} />
                                </button>
                              )}
                            </>
                          ) : (
                            <span
                              title="Super Admin role is system-protected and cannot be restricted or deactivated"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] text-gray-500 bg-gray-100 rounded-lg"
                            >
                              <Lock size={12} />
                              Locked
                            </span>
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

        {/* Pagination */}
        {filteredRoles.length > pageSize && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50 text-xs text-gray-600">
            <span>
              Showing {(currentPage - 1) * pageSize + 1}–
              {Math.min(currentPage * pageSize, filteredRoles.length)} of{" "}
              {filteredRoles.length} roles
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded border border-gray-300 bg-white disabled:opacity-50"
              >
                Previous
              </button>
              <span>
                Page {currentPage} of {totalPages}
              </span>
              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded border border-gray-300 bg-white disabled:opacity-50"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
