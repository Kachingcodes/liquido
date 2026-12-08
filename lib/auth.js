import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getAllowedAdminEmails,
  hashPassword,
  verifyPassword,
} from "./password.js";
import { hasAnyPermission, hasPermission } from "./permissions.js";
import { getAdminAccessContext } from "./rbac.js";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifySessionToken,
} from "./session-token.js";

export {
  getAllowedAdminEmails,
  hashPassword,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifyPassword,
  verifySessionToken,
};

/**
 * Validates the liquido_session cookie and resolves live RBAC access context from Neon.
 * Returns { session, adminContext } on success or { errorResponse } with HTTP 401 on failure.
 */
export async function requireAdmin() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return {
        session: null,
        adminContext: null,
        errorResponse: NextResponse.json(
          { error: "Unauthorized" },
          { status: 401 }
        ),
      };
    }

    const session = await verifySessionToken(token);
    const adminContext = await getAdminAccessContext(session);
    if (!adminContext) {
      return {
        session: null,
        adminContext: null,
        errorResponse: NextResponse.json(
          { error: "Unauthorized" },
          { status: 401 }
        ),
      };
    }

    return { session, adminContext, errorResponse: null };
  } catch {
    return {
      session: null,
      adminContext: null,
      errorResponse: NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }
}

/**
 * Requires an active admin session AND a specific module action permission (returns 403 if denied).
 */
export async function requirePermission(moduleKey, actionKey = "view") {
  const { session, adminContext, errorResponse } = await requireAdmin();
  if (errorResponse) {
    return { session: null, adminContext: null, errorResponse };
  }

  if (!hasPermission(adminContext, moduleKey, actionKey)) {
    return {
      session,
      adminContext,
      errorResponse: NextResponse.json(
        {
          error: "Forbidden",
          message: "You do not have permission to perform this action.",
          moduleKey,
          actionKey,
        },
        { status: 403 }
      ),
    };
  }

  return { session, adminContext, errorResponse: null };
}

/**
 * Requires an active admin session AND at least one of the specified `(moduleKey, actionKey)` permissions.
 */
export async function requireAnyPermission(checks) {
  const { session, adminContext, errorResponse } = await requireAdmin();
  if (errorResponse) {
    return { session: null, adminContext: null, errorResponse };
  }

  if (!hasAnyPermission(adminContext, checks)) {
    return {
      session,
      adminContext,
      errorResponse: NextResponse.json(
        {
          error: "Forbidden",
          message: "You do not have permission to access this resource.",
        },
        { status: 403 }
      ),
    };
  }

  return { session, adminContext, errorResponse: null };
}

/**
 * Requires an active Super Admin session.
 */
export async function requireSuperAdmin() {
  const { session, adminContext, errorResponse } = await requireAdmin();
  if (errorResponse) {
    return { session: null, adminContext: null, errorResponse };
  }

  if (!adminContext.isSuperAdmin) {
    return {
      session,
      adminContext,
      errorResponse: NextResponse.json(
        {
          error: "Forbidden",
          message: "Super Admin privileges are required for this operation.",
        },
        { status: 403 }
      ),
    };
  }

  return { session, adminContext, errorResponse: null };
}
