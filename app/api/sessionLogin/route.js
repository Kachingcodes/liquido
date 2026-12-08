import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { query } from "@/lib/db";
import {
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  signSessionToken,
  verifyPassword,
} from "@/lib/auth";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Please enter your email and password." },
        { status: 400 }
      );
    }

    const { rows } = await query(
      `SELECT id, email, password_hash, name, is_active
       FROM admin_users
       WHERE LOWER(email) = $1
       LIMIT 1`,
      [email]
    );

    const adminUser = rows[0];
    if (
      !adminUser ||
      !adminUser.is_active ||
      !verifyPassword(password, adminUser.password_hash)
    ) {
      return NextResponse.json(
        { success: false, error: "Incorrect email or password." },
        { status: 401 }
      );
    }

    const token = await signSessionToken({
      sub: adminUser.id,
      email: adminUser.email,
      name: adminUser.name,
    });

    try {
      await query(
        `UPDATE admin_users SET last_login_at = NOW() WHERE id = $1`,
        [adminUser.id]
      );
      await query(
        `INSERT INTO admin_audit_logs
           (actor_user_id, actor_email, actor_name, module_key, action, target_type, target_id, target_label)
         VALUES ($1, $2, $3, 'roles_permissions', 'login', 'admin_session', $1, $2)`,
        [adminUser.id, adminUser.email, adminUser.name || ""]
      );
    } catch (auditErr) {
      console.warn("Non-fatal login audit update failure:", auditErr.message);
    }

    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, {
      maxAge: SESSION_MAX_AGE_SECONDS,
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return NextResponse.json({
      success: true,
      user: {
        email: adminUser.email,
        name: adminUser.name,
      },
    });
  } catch (error) {
    console.error("Session login error:", error.message);
    return NextResponse.json(
      { success: false, error: "Unable to sign in. Please try again." },
      { status: 500 }
    );
  }
}
