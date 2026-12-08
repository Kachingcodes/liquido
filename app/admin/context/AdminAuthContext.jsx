"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { hasAnyPermission, hasPermission } from "@/lib/permissions";

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshPermissions = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading((prev) => prev);
    }
    try {
      const res = await fetch("/api/admin/me", { cache: "no-store" });
      if (res.status === 401) {
        setUser(null);
        router.replace("/login");
        return null;
      }
      if (!res.ok) {
        return null;
      }
      const data = await res.json();
      setUser(data.user || null);
      if (data.user?.email) {
        try {
          localStorage.setItem("adminEmail", data.user.email);
        } catch {
          // ignore storage failures
        }
      }
      return data.user || null;
    } catch (error) {
      console.error("Failed to load admin permissions:", error);
      return null;
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    refreshPermissions({ silent: true });
  }, [pathname, refreshPermissions]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      refreshPermissions({ silent: true });
    }, 30000);
    return () => clearInterval(intervalId);
  }, [refreshPermissions]);

  const can = useCallback(
    (moduleKey, actionKey = "view") => hasPermission(user, moduleKey, actionKey),
    [user]
  );

  const canAny = useCallback(
    (checks) => hasAnyPermission(user, checks),
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      role: user?.role || null,
      isSuperAdmin: Boolean(user?.isSuperAdmin),
      permissions: user?.permissions || {},
      loading,
      can,
      canAny,
      refreshPermissions,
    }),
    [user, loading, can, canAny, refreshPermissions]
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) {
    throw new Error("useAdminAuth must be used inside AdminAuthProvider");
  }
  return ctx;
}
