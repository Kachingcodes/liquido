import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getAllowedAdminEmails,
  hashPassword,
  verifyPassword,
} from "./password.js";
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
 * Validates the liquido_session cookie inside Route Handlers for protected /api/admin/* endpoints.
 * Returns { session } on success or { errorResponse } with HTTP 401 on failure.
 */
export async function requireAdmin() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) {
      return {
        session: null,
        errorResponse: NextResponse.json(
          { error: "Unauthorized" },
          { status: 401 }
        ),
      };
    }

    const session = await verifySessionToken(token);
    return { session, errorResponse: null };
  } catch {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      ),
    };
  }
}
