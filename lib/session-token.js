import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "liquido_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 5; // 5 days

function getJwtSecret() {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("AUTH_SECRET environment variable must be configured.");
  }
  return new TextEncoder().encode(secret);
}

/**
 * Signs a 5-day HS256 JWT session token for an authenticated admin user.
 */
export async function signSessionToken({ sub, email, name = "" }) {
  return new SignJWT({ email, name, role: "admin" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(sub))
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE_SECONDS}s`)
    .sign(getJwtSecret());
}

/**
 * Verifies a JWT session cookie string and returns its payload, or throws if invalid/expired.
 */
export async function verifySessionToken(token) {
  if (!token || typeof token !== "string") {
    throw new Error("Missing session token");
  }
  const { payload } = await jwtVerify(token, getJwtSecret(), {
    algorithms: ["HS256"],
  });
  return payload;
}
