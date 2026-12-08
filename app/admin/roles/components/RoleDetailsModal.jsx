"use client";

import { useEffect, useState } from "react";
import { X, ShieldCheck, Users, Pencil, CheckCircle2, Lock } from "lucide-react";
import { ADMIN_MODULES, buildFullPermissionsMap, normalizePermissionsMap } from "@/lib/permissions";

function formatDateTime(val) {
  if (!val) return "—";
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("en-NG", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function RoleDetailsModal({
  roleSummary,
  canEdit,
  onClose,
  onEditRole,
}) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!roleSummary?.id) {
      setDetails(null);
      return;
    }

    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const res = await fetch(`/api/admin/roles/${roleSummary.id}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setDetails(data.role || null);
      } catch (err) {
        console.error("Failed to fetch role details:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [roleSummary?.id]);

  if (!roleSummary) return null;

  const role = details || roleSummary;
  const permissionsMap = role.isSuperAdmin
    ? buildFullPermissionsMap()
    : normalizePermissionsMap(role.permissions || {});
  const assignedUsers = details?.assignedUsers || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-[#1C4672] text-white">
          <div className="flex items-center gap-2.5">
            <ShieldCheck size={20} />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-semibold">{role.name}</h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                    role.isActive
                      ? "bg-green-500/20 text-green-100 border border-green-300/30"
                      : "bg-gray-500/30 text-gray-200"
                  }`}
                >
                  {role.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <p className="text-xs text-blue-100">
                Role summary, granted permissions, and assigned administrators
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition"
            aria-label="Close details"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Metadata grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl bg-gray-50 border border-gray-200 p-4 text-xs">
            <div>
              <span className="text-gray-500 block mb-0.5">Created</span>
              <span className="font-semibold text-gray-800">
                {formatDateTime(role.createdAt)}
              </span>
            </div>
            <div>
              <span className="text-gray-500 block mb-0.5">Last Modified</span>
              <span className="font-semibold text-gray-800">
                {formatDateTime(role.updatedAt)}
              </span>
            </div>
            <div>
              <span className="text-gray-500 block mb-0.5">Assigned Users</span>
              <span className="font-semibold text-gray-800">
                {role.assignedUsersCount ?? assignedUsers.length} user(s)
              </span>
            </div>
            <div className="sm:col-span-3 pt-2 border-t border-gray-200">
              <span className="text-gray-500 block mb-0.5">Description</span>
              <p className="text-gray-800 text-sm">
                {role.description || "No description provided."}
              </p>
            </div>
          </div>

          {/* Assigned Users */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2 mb-2.5">
              <Users size={16} className="text-[#1C4672]" />
              Assigned Administrators
            </h3>
            {loading && !details ? (
              <p className="text-xs text-gray-500">Loading assigned users...</p>
            ) : assignedUsers.length === 0 ? (
              <div className="rounded-xl border border-dashed border-gray-300 p-4 text-xs text-gray-500">
                No administrators are currently assigned to this role.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {assignedUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 truncate">
                        {user.name || "Unnamed Admin"}
                      </p>
                      <p className="text-gray-500 truncate">{user.email}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-medium shrink-0 ${
                        user.isActive
                          ? "bg-green-100 text-green-800"
                          : "bg-gray-200 text-gray-700"
                      }`}
                    >
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Accessible Modules & Actions */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-2.5">
              Modules & Granted Actions
            </h3>
            <div className="space-y-2.5">
              {ADMIN_MODULES.map((mod) => {
                const granted = permissionsMap[mod.key] || [];
                const hasAny = granted.length > 0;
                return (
                  <div
                    key={mod.key}
                    className={`rounded-xl border px-4 py-3 ${
                      hasAny
                        ? "border-gray-200 bg-white"
                        : "border-gray-100 bg-gray-50/60 opacity-65"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-gray-900">
                        {mod.label}
                      </span>
                      {!hasAny ? (
                        <span className="text-xs text-gray-500">No access</span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {granted.map((act) => (
                            <span
                              key={act}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-blue-50 text-[#1C4672] border border-blue-200 capitalize"
                            >
                              <CheckCircle2 size={11} />
                              {act === "view" ? "Page Access (View)" : act}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
          {role.isSuperAdmin ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-gray-500">
              <Lock size={14} />
              System-protected Super Admin role cannot be restricted.
            </span>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-100 transition"
            >
              Close
            </button>
            {canEdit && !role.isSuperAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditRole(role, "permissions");
                }}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1C4672] rounded-xl hover:bg-[#16385B] transition"
              >
                <Pencil size={15} />
                Edit Role & Permissions
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
