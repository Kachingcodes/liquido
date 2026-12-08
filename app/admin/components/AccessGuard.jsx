"use client";

import Link from "next/link";
import { ShieldAlert, ArrowLeft, Lock } from "lucide-react";
import { Quicksand } from "next/font/google";
import { ADMIN_MODULES } from "@/lib/permissions";
import { useAdminAuth } from "../context/AdminAuthContext";

const quick = Quicksand({ subsets: ["latin"], weight: ["600", "700"] });

export function PermissionGate({
  moduleKey,
  actionKey = "view",
  checks = null,
  fallback = null,
  children,
}) {
  const { loading, can, canAny } = useAdminAuth();
  if (loading) return null;

  const allowed = checks ? canAny(checks) : can(moduleKey, actionKey);
  return allowed ? children : fallback;
}

export function AccessDeniedView({
  title = "Access Denied",
  message = "Your assigned role does not include permission to access this module.",
  moduleLabel = null,
}) {
  const { user, can } = useAdminAuth();

  const firstPermittedModule = ADMIN_MODULES.find(
    (mod) => mod.key !== "audit_logs" && can(mod.key, "view")
  );

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-lg w-full bg-white border border-gray-200 rounded-2xl shadow-sm p-8 text-center">
        <div className="mx-auto mb-5 w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center">
          <ShieldAlert size={28} />
        </div>

        <h1 className={`${quick.className} text-2xl font-bold text-[#1C4672] mb-2`}>
          {title}
        </h1>
        <p className="text-sm text-gray-600 leading-relaxed mb-5">{message}</p>

        <div className="rounded-xl bg-gray-50 border border-gray-200 px-4 py-3 text-left text-xs text-gray-600 space-y-1.5 mb-6">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-gray-500">Signed in as</span>
            <span className="font-semibold text-gray-800">{user?.email || "Admin"}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-gray-500">Assigned Role</span>
            <span className="inline-flex items-center gap-1 font-semibold text-[#1C4672]">
              <Lock size={12} />
              {user?.role?.name || "Unassigned"}
              {user?.role && !user.role.isActive ? " (Inactive)" : ""}
            </span>
          </div>
          {moduleLabel && (
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-gray-500">Restricted Module</span>
              <span className="font-semibold text-red-600">{moduleLabel}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {firstPermittedModule ? (
            <Link
              href={firstPermittedModule.href}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1C4672] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#16385B] transition"
            >
              <ArrowLeft size={16} />
              Go to {firstPermittedModule.label}
            </Link>
          ) : (
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl bg-[#1C4672] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#16385B] transition"
            >
              <ArrowLeft size={16} />
              Return to Storefront
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function RequirePagePermission({
  moduleKey,
  actionKey = "view",
  checks = null,
  moduleLabel = null,
  children,
}) {
  const { loading, can, canAny } = useAdminAuth();

  if (loading) {
    return (
      <div className="min-h-[55vh] flex items-center justify-center text-sm text-gray-500">
        Verifying permissions...
      </div>
    );
  }

  const allowed = checks ? canAny(checks) : can(moduleKey, actionKey);

  if (!allowed) {
    return <AccessDeniedView moduleLabel={moduleLabel || moduleKey} />;
  }

  return children;
}
