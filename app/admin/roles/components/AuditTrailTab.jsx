"use client";

import { Fragment, useCallback, useEffect, useState } from "react";
import {
  Search,
  Download,
  History,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from "lucide-react";
import { ADMIN_MODULE_MAP, ADMIN_MODULES } from "@/lib/permissions";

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
    second: "2-digit",
  });
}

const ACTION_BADGE_STYLES = {
  create: "bg-green-100 text-green-800",
  approve: "bg-emerald-100 text-emerald-800",
  edit: "bg-blue-100 text-blue-800",
  update: "bg-blue-100 text-blue-800",
  manage: "bg-indigo-100 text-indigo-800",
  assign_role: "bg-purple-100 text-purple-800",
  activate: "bg-teal-100 text-teal-800",
  deactivate: "bg-amber-100 text-amber-800",
  delete: "bg-red-100 text-red-800",
  login: "bg-gray-100 text-gray-700",
};

export default function AuditTrailTab({ canExport, refreshTrigger = 0 }) {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [moduleFilter, setModuleFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 25,
    total: 0,
    totalPages: 1,
  });
  const [expandedId, setExpandedId] = useState(null);

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("limit", "25");
      if (moduleFilter !== "all") params.set("module", moduleFilter);
      if (actionFilter !== "all") params.set("action", actionFilter);
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/admin/audit-logs?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = await res.json();
      setLogs(data.logs || []);
      setPagination(
        data.pagination || { page: 1, limit: 25, total: 0, totalPages: 1 }
      );
    } catch (err) {
      console.error("Failed to load audit logs:", err);
    } finally {
      setLoading(false);
    }
  }, [page, moduleFilter, actionFilter, search]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs, refreshTrigger]);

  function handleExportCsv() {
    const params = new URLSearchParams();
    params.set("format", "csv");
    if (moduleFilter !== "all") params.set("module", moduleFilter);
    if (actionFilter !== "all") params.set("action", actionFilter);
    if (search.trim()) params.set("search", search.trim());
    window.location.href = `/api/admin/audit-logs?${params.toString()}`;
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-white border border-gray-200 rounded-xl p-4">
        <div className="flex flex-col sm:flex-row flex-wrap sm:items-center gap-3 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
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
              placeholder="Search actor email, target name, or ID..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
            />
          </div>

          <select
            value={moduleFilter}
            onChange={(e) => {
              setModuleFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
            aria-label="Filter audit logs by module"
          >
            <option value="all">All Modules</option>
            {ADMIN_MODULES.map((mod) => (
              <option key={mod.key} value={mod.key}>
                {mod.label}
              </option>
            ))}
          </select>

          <select
            value={actionFilter}
            onChange={(e) => {
              setActionFilter(e.target.value);
              setPage(1);
            }}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
            aria-label="Filter audit logs by action"
          >
            <option value="all">All Actions</option>
            <option value="create">Create</option>
            <option value="edit">Edit</option>
            <option value="update">Update</option>
            <option value="approve">Approve</option>
            <option value="manage">Manage</option>
            <option value="assign_role">Assign Role</option>
            <option value="activate">Activate</option>
            <option value="deactivate">Deactivate</option>
            <option value="delete">Delete</option>
            <option value="login">Login</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadLogs}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-xl border border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            <RefreshCw size={14} />
            Refresh
          </button>

          {canExport && (
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-xl bg-[#1C4672] text-white hover:bg-[#16385B]"
            >
              <Download size={14} />
              Export CSV
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-gray-500">
            Loading audit trail...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-10 text-center">
            <History size={28} className="mx-auto text-gray-400 mb-2" />
            <p className="text-sm font-medium text-gray-700">No audit events recorded yet.</p>
            <p className="text-xs text-gray-500 mt-1">
              Role modifications, permission updates, user assignments, and admin actions appear here.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b border-gray-200 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-4 py-3 font-semibold">Timestamp</th>
                  <th className="px-4 py-3 font-semibold">Actor</th>
                  <th className="px-4 py-3 font-semibold">Module</th>
                  <th className="px-4 py-3 font-semibold">Action</th>
                  <th className="px-4 py-3 font-semibold">Target</th>
                  <th className="px-4 py-3 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {logs.map((entry) => {
                  const isExpanded = expandedId === entry.id;
                  const modLabel =
                    ADMIN_MODULE_MAP[entry.moduleKey]?.label || entry.moduleKey;
                  const badgeStyle =
                    ACTION_BADGE_STYLES[entry.action] || "bg-gray-100 text-gray-700";

                  return (
                    <Fragment key={entry.id}>
                      <tr className="hover:bg-gray-50/70 transition">
                        <td className="px-4 py-3 text-xs text-gray-600 whitespace-nowrap">
                          {formatDateTime(entry.createdAt)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="text-xs">
                            <p className="font-semibold text-gray-900">
                              {entry.actorName || "Admin"}
                            </p>
                            <p className="text-gray-500">{entry.actorEmail}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-gray-800">
                          {modLabel}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize ${badgeStyle}`}
                          >
                            {entry.action.replace("_", " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-700">
                          <span className="text-gray-500">{entry.targetType}:</span>{" "}
                          <span className="font-medium text-gray-900">
                            {entry.targetLabel || entry.targetId || "—"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {entry.previousValue || entry.newValue ? (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedId(isExpanded ? null : entry.id)
                              }
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1C4672] hover:underline"
                            >
                              {isExpanded ? (
                                <>
                                  Hide Diff <ChevronUp size={14} />
                                </>
                              ) : (
                                <>
                                  View Diff <ChevronDown size={14} />
                                </>
                              )}
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">—</span>
                          )}
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr key={`${entry.id}-diff`} className="bg-gray-50">
                          <td colSpan={6} className="px-4 py-3">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                              <div className="rounded-lg border border-gray-200 bg-white p-3">
                                <span className="font-semibold text-gray-500 block mb-1">
                                  Previous Value
                                </span>
                                <pre className="whitespace-pre-wrap break-words text-[11px] text-gray-700 font-mono">
                                  {entry.previousValue
                                    ? JSON.stringify(entry.previousValue, null, 2)
                                    : "None"}
                                </pre>
                              </div>
                              <div className="rounded-lg border border-gray-200 bg-white p-3">
                                <span className="font-semibold text-[#1C4672] block mb-1">
                                  Updated Value
                                </span>
                                <pre className="whitespace-pre-wrap break-words text-[11px] text-gray-700 font-mono">
                                  {entry.newValue
                                    ? JSON.stringify(entry.newValue, null, 2)
                                    : "Deleted / None"}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pagination.total > pagination.limit && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50 text-xs text-gray-600">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} total
              events)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded border border-gray-300 bg-white disabled:opacity-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() =>
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }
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
