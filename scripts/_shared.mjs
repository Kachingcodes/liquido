import fs from "node:fs";
import path from "node:path";

/**
 * Loads environment variables from .env.local if not already present in process.env.
 */
export function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let value = trimmed.slice(eqIdx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = value;
    }
  }
}

/**
 * Initializes Firebase Admin Firestore read-only client from env credentials without logging secrets.
 */
export async function getAdminFirestore() {
  loadLocalEnv();
  const { cert, getApps, initializeApp } = await import("firebase-admin/app");
  const { getFirestore } = await import("firebase-admin/firestore");

  const projectId =
    process.env.FIREBASE_ADMIN_PROJECT_ID ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  const clientEmail = process.env.FIREBASE_ADMIN_CLIENT_EMAIL;
  const privateKey = process.env.FIREBASE_ADMIN_PRIVATE_KEY?.replace(/\\n/g, "\n");

  if (!projectId || !clientEmail || !privateKey) {
    throw new Error("Firebase Admin environment variables are missing.");
  }

  const app =
    getApps().length === 0
      ? initializeApp({
          credential: cert({ projectId, clientEmail, privateKey }),
        })
      : getApps()[0];

  return getFirestore(app);
}

/**
 * Recursively serializes Firestore values (Timestamps, GeoPoints, DocumentRefs) into JSON-safe objects.
 */
export function serializeFirestoreValue(value) {
  if (value === null || value === undefined) return value;

  if (typeof value?.toDate === "function" && typeof value?.seconds === "number") {
    return {
      __type: "firestore_timestamp",
      iso: value.toDate().toISOString(),
      seconds: value.seconds,
      nanoseconds: value.nanoseconds ?? 0,
    };
  }

  if (value instanceof Date) {
    return {
      __type: "firestore_timestamp",
      iso: value.toISOString(),
    };
  }

  if (Array.isArray(value)) {
    return value.map(serializeFirestoreValue);
  }

  if (typeof value === "object") {
    if (typeof value.path === "string" && typeof value.id === "string") {
      return { __type: "document_ref", path: value.path, id: value.id };
    }
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = serializeFirestoreValue(v);
    }
    return out;
  }

  return value;
}

/**
 * Parses a serialized Firestore timestamp, Date, seconds object, or ISO string into a JS Date or null.
 */
export function parseTimestamp(value) {
  if (!value) return null;
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value === "object") {
    if (value.__type === "firestore_timestamp" && value.iso) {
      const d = new Date(value.iso);
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (typeof value.toDate === "function") {
      const d = value.toDate();
      return Number.isNaN(d.getTime()) ? null : d;
    }
    if (typeof value.seconds === "number") {
      return new Date(value.seconds * 1000);
    }
  }
  if (typeof value === "string" || typeof value === "number") {
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

/**
 * Returns path to the latest Firestore backup JSON file, or null if none exists.
 */
export function getLatestBackupPath() {
  const manifestPath = path.resolve(process.cwd(), "backups", "latest.json");
  if (!fs.existsSync(manifestPath)) return null;
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  if (!manifest.backupFile) return null;
  const fullPath = path.resolve(process.cwd(), manifest.backupFile);
  return fs.existsSync(fullPath) ? fullPath : null;
}
