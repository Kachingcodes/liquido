"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { X, CheckSquare, Square, AlertTriangle, Shield } from "lucide-react";
import {
  ACTION_LABELS,
  ADMIN_MODULES,
  buildEmptyPermissionsMap,
  buildFullPermissionsMap,
  countEnabledPermissions,
  normalizePermissionsMap,
} from "@/lib/permissions";

export default function RoleFormModal({
  isOpen,
  initialRole = null,
  focusSection = "details",
  saving = false,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(initialRole);
  const matrixRef = useRef(null);

  const initialPermMap = useMemo(
    () =>
      initialRole
        ? normalizePermissionsMap(initialRole.permissions || {})
        : buildEmptyPermissionsMap(),
    [initialRole]
  );

  const [name, setName] = useState(() => initialRole?.name || "");
  const [description, setDescription] = useState(
    () => initialRole?.description || ""
  );
  const [isActive, setIsActive] = useState(() =>
    initialRole ? Boolean(initialRole.isActive) : true
  );
  const [permissions, setPermissions] = useState(() => initialPermMap);
  const [error, setError] = useState("");
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);

  useEffect(() => {
    if (isOpen && focusSection === "permissions") {
      const id = setTimeout(() => {
        matrixRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
      return () => clearTimeout(id);
    }
  }, [isOpen, focusSection]);

  if (!isOpen) return null;

  const totalAvailable = ADMIN_MODULES.reduce(
    (sum, mod) => sum + mod.actions.length,
    0
  );
  const enabledCount = countEnabledPermissions(permissions);

  const permissionDiff = (() => {
    if (!isEditing) return { added: 0, removed: 0 };
    let added = 0;
    let removed = 0;
    for (const mod of ADMIN_MODULES) {
      const prevSet = new Set(initialPermMap[mod.key] || []);
      const nextSet = new Set(permissions[mod.key] || []);
      for (const act of nextSet) {
        if (!prevSet.has(act)) added += 1;
      }
      for (const act of prevSet) {
        if (!nextSet.has(act)) removed += 1;
      }
    }
    return { added, removed };
  })();

  function toggleAction(moduleKey, actionKey) {
    setPermissions((prev) => {
      const current = new Set(prev[moduleKey] || []);
      if (current.has(actionKey)) {
        current.delete(actionKey);
      } else {
        current.add(actionKey);
      }
      return normalizePermissionsMap({
        ...prev,
        [moduleKey]: [...current],
      });
    });
  }

  function toggleModuleAll(mod) {
    setPermissions((prev) => {
      const current = prev[mod.key] || [];
      const hasAll = mod.actions.every((a) => current.includes(a));
      return normalizePermissionsMap({
        ...prev,
        [mod.key]: hasAll ? [] : [...mod.actions],
      });
    });
  }

  function handleSelectAll() {
    setPermissions(buildFullPermissionsMap());
  }

  function handleClearAll() {
    setPermissions(buildEmptyPermissionsMap());
  }

  function handleFormSubmit(e) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Role name is required.");
      return;
    }

    if (
      isEditing &&
      (permissionDiff.added > 0 || permissionDiff.removed > 0) &&
      !confirmSaveOpen
    ) {
      setConfirmSaveOpen(true);
      return;
    }

    executeSubmit();
  }

  function executeSubmit() {
    setError("");
    onSubmit({
      name: name.trim(),
      description: description.trim(),
      isActive,
      permissions,
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-[#1C4672] text-white">
          <div className="flex items-center gap-2.5">
            <Shield size={20} />
            <div>
              <h2 className="text-lg font-semibold">
                {isEditing ? `Edit Role: ${initialRole.name}` : "Create New Role"}
              </h2>
              <p className="text-xs text-blue-100">
                Configure role details and assign page-level and action-level permissions.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition"
            aria-label="Close modal"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <form
          onSubmit={handleFormSubmit}
          className="flex-1 overflow-y-auto px-6 py-5 space-y-6"
        >
          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Inventory Manager, Order Verifier, Content Editor"
                className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role Status
              </label>
              <select
                value={isActive ? "active" : "inactive"}
                onChange={(e) => setIsActive(e.target.value === "active")}
                className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role Description
              </label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what responsibilities this role holds..."
                className="w-full px-3.5 py-2 text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1C4672]"
              />
            </div>
          </div>

          {/* Permission Matrix Header & Bulk Actions */}
          <div
            ref={matrixRef}
            className="border border-gray-200 rounded-2xl overflow-hidden"
          >
            <div className="bg-gray-50 px-5 py-3.5 border-b border-gray-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-gray-900">
                  Permission Matrix
                </h3>
                <p className="text-xs text-gray-500">
                  {enabledCount} of {totalAvailable} permissions selected across{" "}
                  {ADMIN_MODULES.length} application modules.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSelectAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#1C4672] text-[#1C4672] hover:bg-blue-50 transition"
                >
                  <CheckSquare size={14} />
                  Select All
                </button>
                <button
                  type="button"
                  onClick={handleClearAll}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-gray-300 text-gray-700 hover:bg-gray-100 transition"
                >
                  <Square size={14} />
                  Clear All
                </button>
              </div>
            </div>

            {/* Matrix Rows */}
            <div className="divide-y divide-gray-200">
              {ADMIN_MODULES.map((mod) => {
                const selected = permissions[mod.key] || [];
                const hasPageView = selected.includes("view");
                const actionList = mod.actions.filter((a) => a !== "view");
                const allModuleChecked = mod.actions.every((a) =>
                  selected.includes(a)
                );

                return (
                  <div key={mod.key} className="p-4 sm:px-5 space-y-3 bg-white">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm text-gray-900">
                            {mod.label}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-medium bg-gray-100 text-gray-700">
                            {selected.length}/{mod.actions.length} granted
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {mod.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => toggleModuleAll(mod)}
                        className="self-start sm:self-center text-xs font-medium text-[#1C4672] hover:underline whitespace-nowrap"
                      >
                        {allModuleChecked ? "Unselect Module" : "Select All in Module"}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
                      {/* Page-Level Permission */}
                      <div className="lg:col-span-4 rounded-xl border border-blue-100 bg-blue-50/40 p-3">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#1C4672] mb-2">
                          Page-Level Access
                        </div>
                        <label className="flex items-start gap-2 cursor-pointer text-xs text-gray-800">
                          <input
                            type="checkbox"
                            checked={hasPageView}
                            onChange={() => toggleAction(mod.key, "view")}
                            className="mt-0.5 rounded border-gray-300 text-[#1C4672] focus:ring-[#1C4672]"
                          />
                          <span>
                            <span className="font-medium block">
                              {mod.actionLabels?.view || ACTION_LABELS.view}
                            </span>
                            <span className="text-[11px] text-gray-500">
                              Sidebar visibility & page entry
                            </span>
                          </span>
                        </label>
                      </div>

                      {/* Action-Level Permissions */}
                      <div className="lg:col-span-8 rounded-xl border border-gray-200 bg-gray-50/50 p-3">
                        <div className="text-[11px] font-semibold uppercase tracking-wide text-gray-600 mb-2">
                          Action-Level Permissions
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {actionList.map((actionKey) => {
                            const checked = selected.includes(actionKey);
                            return (
                              <label
                                key={actionKey}
                                className={`flex items-start gap-2 cursor-pointer rounded-lg px-2.5 py-1.5 border text-xs transition ${
                                  checked
                                    ? "bg-white border-[#1C4672]/40 text-gray-900"
                                    : "border-transparent hover:bg-white text-gray-700"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleAction(mod.key, actionKey)}
                                  className="mt-0.5 rounded border-gray-300 text-[#1C4672] focus:ring-[#1C4672]"
                                />
                                <span>
                                  <span className="font-medium capitalize">
                                    {actionKey}
                                  </span>
                                  <span className="block text-[11px] text-gray-500">
                                    {mod.actionLabels?.[actionKey] ||
                                      ACTION_LABELS[actionKey]}
                                  </span>
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Significant permission change confirmation banner */}
          {confirmSaveOpen && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <AlertTriangle size={20} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="text-xs text-amber-900">
                  <p className="font-semibold text-sm">
                    Confirm Permission Update
                  </p>
                  <p className="mt-0.5">
                    You are adding {permissionDiff.added} and removing{" "}
                    {permissionDiff.removed} permission(s) on{" "}
                    <strong>{initialRole?.name}</strong> (
                    {initialRole?.assignedUsersCount || 0} assigned user(s) will
                    reflect changes immediately).
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmSaveOpen(false)}
                  className="px-3 py-1.5 text-xs font-medium rounded-lg border border-amber-300 bg-white text-amber-900 hover:bg-amber-100"
                >
                  Review
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={executeSubmit}
                  className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#1C4672] text-white hover:bg-[#16385B] disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Confirm & Save"}
                </button>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-sm font-medium text-white bg-[#1C4672] rounded-xl hover:bg-[#16385B] disabled:opacity-60 transition"
            >
              {saving
                ? "Saving..."
                : isEditing
                  ? "Save Role Changes"
                  : "Create Role"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
