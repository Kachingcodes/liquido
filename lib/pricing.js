/**
 * Parses configured prices such as 8000, "8000", "#2,000", "₦4,500", "N 2,500.50" into a finite non-negative number.
 * Returns null if the input cannot be parsed into a valid non-negative price.
 */
export function parsePrice(rawPrice) {
  if (typeof rawPrice === "number") {
    return Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : null;
  }

  if (typeof rawPrice !== "string") {
    return null;
  }

  const trimmed = rawPrice.trim();
  if (!trimmed) return null;

  // Reject explicit negative values
  if (/^-/.test(trimmed)) return null;

  // Remove currency markers (₦, #, N, NGN), commas, and whitespace
  const cleaned = trimmed
    .replace(/NGN/gi, "")
    .replace(/[₦#,N\s]/gi, "");

  if (!/^\d+(\.\d+)?$/.test(cleaned)) {
    return null;
  }

  const num = Number(cleaned);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

/**
 * Formats a numeric or string price consistently in Naira (`₦2,000`).
 * Falls back to empty string if price is not parseable.
 */
export function formatNaira(rawPrice) {
  const numeric = parsePrice(rawPrice);
  if (numeric === null) return "";
  return `₦${numeric.toLocaleString()}`;
}

/**
 * Normalizes a minimum purchase quantity to an integer >= 1.
 */
export function normalizeMinOrderQty(value, fallback = 1) {
  const parsed = Number(value);
  if (Number.isInteger(parsed) && parsed >= 1) {
    return parsed;
  }
  return fallback;
}

/**
 * Validates cart items against each item's configured minimum purchase quantity.
 */
export function validateCartMinimums(cartItems = []) {
  const violations = [];

  for (const item of Array.isArray(cartItems) ? cartItems : []) {
    const minOrderQty = normalizeMinOrderQty(item?.minOrderQty, 1);
    const qty = Number(item?.qty ?? item?.quantity ?? 0);
    if (!Number.isFinite(qty) || qty < minOrderQty) {
      const itemName = item?.name || item?.adTitle || "This product";
      violations.push({
        item,
        minOrderQty,
        qty,
        message: `You must purchase at least ${minOrderQty} unit${minOrderQty === 1 ? "" : "s"} of ${itemName}.`,
      });
    }
  }

  return {
    valid: violations.length === 0,
    violations,
  };
}
