import { query } from "./db.js";

const SENSITIVE_KEYS = new Set(["password", "passwordHash", "password_hash", "token", "secret"]);

function sanitizeAuditValue(value) {
  if (value === undefined || value === null) return null;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeAuditValue(item));
  }
  if (typeof value === "object") {
    const cleaned = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEYS.has(k)) continue;
      cleaned[k] = sanitizeAuditValue(v);
    }
    return cleaned;
  }
  return value;
}

/**
 * Inserts a structured admin audit log entry using an active pg client or the pool.
 */
export async function recordAuditLog(
  clientOrNull,
  {
    actor = null,
    moduleKey,
    action,
    targetType,
    targetId = null,
    targetLabel = "",
    previousValue = null,
    newValue = null,
  }
) {
  const actorUserId = actor?.id || actor?.sub || null;
  const actorEmail = String(actor?.email || "system");
  const actorName = String(actor?.name || "");

  const prevJson =
    previousValue === null || previousValue === undefined
      ? null
      : JSON.stringify(sanitizeAuditValue(previousValue));
  const nextJson =
    newValue === null || newValue === undefined
      ? null
      : JSON.stringify(sanitizeAuditValue(newValue));

  const sql = `
    INSERT INTO admin_audit_logs (
      actor_user_id,
      actor_email,
      actor_name,
      module_key,
      action,
      target_type,
      target_id,
      target_label,
      previous_value,
      new_value
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb)
    RETURNING id, created_at
  `;

  const params = [
    actorUserId,
    actorEmail,
    actorName,
    String(moduleKey || "unknown"),
    String(action || "unknown"),
    String(targetType || "record"),
    targetId === null || targetId === undefined ? null : String(targetId),
    String(targetLabel || ""),
    prevJson,
    nextJson,
  ];

  if (clientOrNull && typeof clientOrNull.query === "function") {
    return clientOrNull.query(sql, params);
  }
  return query(sql, params);
}
