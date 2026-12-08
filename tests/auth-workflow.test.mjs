import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

function ensureLocalEnvLoaded() {
  if (process.env.AUTH_SECRET) return;
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;

  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let value = trimmed.slice(eqIndex + 1).trim();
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

function collectJsFiles(dirPath, results = []) {
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      collectJsFiles(fullPath, results);
    } else if (/\.(js|jsx|mjs)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

ensureLocalEnvLoaded();

test("hashPassword and verifyPassword support scrypt and bcrypt hashes and reject invalid inputs", async () => {
  const { hashPassword, verifyPassword } = await import("../lib/password.js");
  const { default: bcrypt } = await import("bcryptjs");

  const hash = hashPassword("StrongPass#2026");
  assert.ok(hash.includes(":"), "Expected salt:hash format");
  assert.equal(verifyPassword("StrongPass#2026", hash), true);
  assert.equal(verifyPassword("WrongPass#2026", hash), false);
  assert.equal(verifyPassword("StrongPass#2026", "malformed-hash"), false);
  assert.throws(() => hashPassword("short"), /at least 8 characters/);

  const bcryptHash = bcrypt.hashSync("BcryptPass#2026", 10);
  assert.equal(verifyPassword("BcryptPass#2026", bcryptHash), true);
  assert.equal(verifyPassword("WrongPass#2026", bcryptHash), false);
});

test("signSessionToken and verifySessionToken roundtrip valid JWT and reject tampered tokens", async () => {
  const { signSessionToken, verifySessionToken } = await import(
    "../lib/session-token.js"
  );

  const token = await signSessionToken({
    sub: "test-admin-1",
    email: "adminkachi@liquido.com",
    name: "Test Admin",
  });

  const payload = await verifySessionToken(token);
  assert.equal(payload.sub, "test-admin-1");
  assert.equal(payload.email, "adminkachi@liquido.com");
  assert.equal(payload.role, "admin");

  await assert.rejects(() => verifySessionToken(`${token}tampered`));
});

test("SQL boundary & Firebase isolation guardrails in app/ client components", () => {
  const appFiles = collectJsFiles(path.resolve(process.cwd(), "app"));
  const libFiles = collectJsFiles(path.resolve(process.cwd(), "lib"));

  for (const filePath of [...appFiles, ...libFiles]) {
    const content = fs.readFileSync(filePath, "utf8");
    const rel = path.relative(process.cwd(), filePath);

    assert.ok(
      !content.includes("firebase/"),
      `Unexpected Firebase import/reference in migrated source: ${rel}`
    );

    if (/^\s*["']use client["']/.test(content)) {
      assert.ok(
        !/\bfrom\s+["']pg["']/.test(content),
        `Client component must not import pg: ${rel}`
      );
      assert.ok(
        !/@\/lib\/db\b/.test(content),
        `Client component must not import @/lib/db: ${rel}`
      );
    }
  }
});

test("Pricing parser/formatter and per-product minimum quantity validation handle all Hero and catalog inputs", async () => {
  const {
    parsePrice,
    formatNaira,
    normalizeMinOrderQty,
    validateCartMinimums,
  } = await import("../lib/pricing.js");

  assert.equal(parsePrice("#2,000"), 2000);
  assert.equal(parsePrice("#4,500"), 4500);
  assert.equal(parsePrice("₦ 12,500.50"), 12500.5);
  assert.equal(parsePrice("8000"), 8000);
  assert.equal(parsePrice(3500), 3500);
  assert.equal(parsePrice("-500"), null);
  assert.equal(parsePrice("invalid"), null);

  assert.equal(formatNaira("#2,000"), "₦2,000");
  assert.equal(formatNaira("8000"), "₦8,000");
  assert.equal(normalizeMinOrderQty(6), 6);
  assert.equal(normalizeMinOrderQty(0), 1);
  assert.equal(normalizeMinOrderQty(-3), 1);

  const checkOk = validateCartMinimums([
    { name: "Water", minOrderQty: 6, qty: 6 },
    { name: "Soda", minOrderQty: 3, qty: 4 },
    { name: "Oil", minOrderQty: 1, qty: 1 },
  ]);
  assert.equal(checkOk.valid, true);

  const checkFail = validateCartMinimums([
    { name: "Water", minOrderQty: 6, qty: 6 },
    { name: "Soda", minOrderQty: 3, qty: 2 },
  ]);
  assert.equal(checkFail.valid, false);
  assert.equal(checkFail.violations.length, 1);
  assert.match(checkFail.violations[0].message, /at least 3 units of Soda/);
});

test("Notification alert builders flag low stock <= 2 units and aggregate dashboard orders, bulk orders, inquiries, and reviews", async () => {
  const { getLowStockAlerts, getDashboardAlerts } = await import(
    "../lib/notifications.js"
  );

  const products = [
    {
      id: "p1",
      name: "Sprite",
      variants: [
        { variantId: "v1", volume: "50cl", packSize: "12", stock: 2 },
        { variantId: "v2", volume: "1L", packSize: "6", stock: 5 },
      ],
    },
    {
      id: "p2",
      name: "Nirvana",
      variants: [{ variantId: "v3", volume: "75cl", packSize: "", stock: 0 }],
    },
  ];

  const stockAlerts = getLowStockAlerts(products);
  assert.equal(stockAlerts.length, 2);
  assert.equal(stockAlerts[0].stock, 0);
  assert.equal(stockAlerts[0].severity, "critical");
  assert.equal(stockAlerts[1].stock, 2);
  assert.equal(stockAlerts[1].severity, "warning");

  const dash = getDashboardAlerts({
    products,
    orders: [
      { id: "101", paymentStatus: false, total: 5000, location: "Ikeja" },
      { id: "102", paymentStatus: true, total: 3000, location: "Ogba" },
    ],
    bulkOrders: [
      { id: "b1", name: "Ada", status: "new", eventType: "Wedding", location: "Lekki" },
      { id: "b2", name: "Obi", status: "completed" },
    ],
    inquiries: [
      { id: "m1", name: "Zara", type: "ContactMsg", status: "new", message: "Hi" },
      { id: "m2", name: "Tunde", type: "ContactMsg", status: "read", message: "Done" },
    ],
    testimonials: [
      { id: "t1", name: "Kachi", approved: false, rating: 5, review: "Great!" },
      { id: "t2", name: "Lynn", approved: true, rating: 5, review: "Nice" },
    ],
  });

  assert.equal(dash.counts.lowStock, 2);
  assert.equal(dash.counts.orders, 1);
  assert.equal(dash.counts.bulkOrders, 1);
  assert.equal(dash.counts.inquiries, 1);
  assert.equal(dash.counts.testimonials, 1);
  assert.equal(dash.counts.total, 6);
});
