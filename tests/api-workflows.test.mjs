import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";

function ensureLocalEnvLoaded() {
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

ensureLocalEnvLoaded();

const PORT = 3299;
const BASE_URL = `http://127.0.0.1:${PORT}`;
let serverProcess = null;

async function waitForServerReady(url, timeoutMs = 30000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${url}/api/health`);
      if (res.ok) return;
    } catch {
      // keep waiting until server listens
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("Timed out waiting for Next.js test server to start.");
}

test.before(async () => {
  const nextBin = path.resolve(process.cwd(), "node_modules/next/dist/bin/next");
  const hasBuild = fs.existsSync(path.resolve(process.cwd(), ".next/BUILD_ID"));
  const subcommand = hasBuild ? "start" : "dev";

  serverProcess = spawn(process.execPath, [nextBin, subcommand, "-p", String(PORT)], {
    cwd: process.cwd(),
    env: { ...process.env },
    stdio: "ignore",
  });

  await waitForServerReady(BASE_URL, 45000);
});

test.after(async () => {
  if (serverProcess && !serverProcess.killed) {
    serverProcess.kill();
  }
  const { getPool } = await import("../lib/db.js");
  await getPool().end();
});

test("Public read APIs respond 200 and omit raw credentials", async () => {
  const endpoints = [
    ["/api/health", "ok"],
    ["/api/products", "products"],
    ["/api/categories", "categories"],
    ["/api/delivery-fees", "deliveryFees"],
    ["/api/faqs", "faqs"],
    ["/api/testimonials", "testimonials"],
    ["/api/store-info/settings", "data"],
    ["/api/adverts/trusted", "images"],
  ];

  for (const [route, expectedKey] of endpoints) {
    const res = await fetch(`${BASE_URL}${route}`);
    assert.equal(res.status, 200, `Expected 200 on ${route}`);
    const bodyText = await res.text();
    assert.ok(!bodyText.includes("postgresql://"), `${route} leaked connection string`);
    const json = JSON.parse(bodyText);
    assert.ok(expectedKey in json, `Expected key "${expectedKey}" in ${route}`);
  }
});

test("Unauthenticated admin endpoints reject requests with 401 and /admin redirects to /login", async () => {
  const adminEndpoints = [
    ["GET", "/api/admin/dashboard"],
    ["GET", "/api/admin/orders"],
    ["GET", "/api/admin/products"],
    ["GET", "/api/admin/categories"],
    ["GET", "/api/admin/bulk-orders"],
    ["GET", "/api/admin/inquiries"],
    ["GET", "/api/admin/testimonials"],
    ["GET", "/api/admin/delivery-fees"],
    ["GET", "/api/admin/faqs"],
    ["GET", "/api/admin/store-info/settings"],
    ["GET", "/api/admin/adverts/trusted"],
  ];

  for (const [method, route] of adminEndpoints) {
    const res = await fetch(`${BASE_URL}${route}`, { method });
    assert.equal(res.status, 401, `Expected 401 on unauthenticated ${method} ${route}`);
  }

  const pageRes = await fetch(`${BASE_URL}/admin/orders`, { redirect: "manual" });
  assert.equal(pageRes.status, 307);
  assert.ok(pageRes.headers.get("location")?.includes("/login"));

  const badLoginRes = await fetch(`${BASE_URL}/api/sessionLogin`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "unauthorized@example.com", password: "wrongpassword" }),
  });
  assert.equal(badLoginRes.status, 401);
});

test("POST /api/sessionLogin authenticates active Neon admin_users (scrypt & bcrypt) without requiring ADMIN_EMAILS whitelist", async () => {
  const { query } = await import("../lib/db.js");
  const { hashPassword } = await import("../lib/password.js");
  const { default: bcrypt } = await import("bcryptjs");

  const suffix = Date.now().toString(36);
  const scryptEmail = `test-scrypt-${suffix}@liquido.com`;
  const bcryptEmail = `test-bcrypt-${suffix}@liquido.com`;
  const scryptId = `test-adm-scrypt-${suffix}`;
  const bcryptId = `test-adm-bcrypt-${suffix}`;

  try {
    await query(
      `INSERT INTO admin_users (id, email, password_hash, name, is_active)
       VALUES ($1, $2, $3, 'Test Scrypt Admin', TRUE),
              ($4, $5, $6, 'Test Bcrypt Admin', TRUE)`,
      [
        scryptId,
        scryptEmail,
        hashPassword("ScryptSecret#1"),
        bcryptId,
        bcryptEmail,
        bcrypt.hashSync("BcryptSecret#1", 10),
      ]
    );

    const r1 = await fetch(`${BASE_URL}/api/sessionLogin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: scryptEmail, password: "ScryptSecret#1" }),
    });
    assert.equal(r1.status, 200);
    const j1 = await r1.json();
    assert.equal(j1.success, true);
    assert.equal(j1.user.email, scryptEmail);

    const r2 = await fetch(`${BASE_URL}/api/sessionLogin`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: bcryptEmail, password: "BcryptSecret#1" }),
    });
    assert.equal(r2.status, 200);
    const j2 = await r2.json();
    assert.equal(j2.success, true);
    assert.equal(j2.user.email, bcryptEmail);
  } finally {
    await query("DELETE FROM admin_audit_logs WHERE actor_user_id = ANY($1) OR target_id = ANY($1)", [[scryptId, bcryptId]]);
    await query("DELETE FROM admin_users WHERE id = ANY($1)", [[scryptId, bcryptId]]);
  }
});

test("Full HTTP workflow: catalog CRUD -> order checkout -> atomic payment stock decrement -> cleanup", async () => {
  const { signSessionToken, SESSION_COOKIE_NAME } = await import(
    "../lib/session-token.js"
  );
  const { query } = await import("../lib/db.js");
  const { hashPassword } = await import("../lib/password.js");

  const suffix = Date.now().toString(36);
  const testAdminId = `test-admin-http-${suffix}`;
  const testAdminEmail = `test-admin-http-${suffix}@liquido.com`;

  await query(
    `INSERT INTO admin_users (id, email, password_hash, name, is_active, is_super_admin, role_id)
     VALUES ($1, $2, $3, 'HTTP Test Admin', TRUE, TRUE, 'role-super-admin')`,
    [testAdminId, testAdminEmail, hashPassword("TestPass#2026")]
  );

  const token = await signSessionToken({
    sub: testAdminId,
    email: testAdminEmail,
    name: "HTTP Test Admin",
  });
  const authCookie = `${SESSION_COOKIE_NAME}=${token}`;
  const catId = `test-http-cat-${suffix}`;
  const prodId = `test-http-prod-${suffix}`;
  const varId = `test-http-var-${suffix}`;
  const orderId = `test-http-ord-${suffix}`;
  const failOrderId = `test-http-ord-fail-${suffix}`;
  const faqId = `test-http-faq-${suffix}`;

  try {
    // 1. Admin creates test category + option
    const catRes = await fetch(`${BASE_URL}/api/admin/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: authCookie },
      body: JSON.stringify({
        id: catId,
        name: "Test HTTP Category",
        active: true,
        options: [{ name: "Test HTTP Option", active: true }],
      }),
    });
    assert.equal(catRes.status, 201);
    const catJson = await catRes.json();
    const createdOptId = catJson.category.options[0].id;

    // 2. Admin creates test product with variant stock=6
    const prodRes = await fetch(`${BASE_URL}/api/admin/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: authCookie },
      body: JSON.stringify({
        id: prodId,
        name: "Test HTTP Drink",
        categories: { id: catId, name: "Test HTTP Category" },
        options: { id: createdOptId, name: "Test HTTP Option" },
        isVisible: true,
        variants: [
          {
            variantId: varId,
            volume: "75cl",
            packSize: "6",
            price: 3000,
            stock: 6,
          },
        ],
      }),
    });
    assert.equal(prodRes.status, 201);

    // 3. Storefront places checkout order for qty=4
    const orderRes = await fetch(`${BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dbId: orderId,
        id: `ORD-${suffix}`,
        total: 12000,
        location: "Lekki Phase 1",
        time: "Tomorrow - 12:00 PM",
        payment: "Card",
        items: [
          {
            id: `${prodId}-75cl-6`,
            productId: prodId,
            variantId: varId,
            name: "Test HTTP Drink",
            volume: "75cl",
            packSize: "6",
            price: 3000,
            qty: 4,
          },
        ],
      }),
    });
    assert.equal(orderRes.status, 201);

    // 4. Admin marks order as paid -> stock drops 6 -> 2
    const payRes = await fetch(`${BASE_URL}/api/admin/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: authCookie },
      body: JSON.stringify({ paymentStatus: true, clientName: "Test Buyer" }),
    });
    assert.equal(payRes.status, 200);
    const payJson = await payRes.json();
    assert.equal(payJson.order.paymentStatus, true);
    assert.equal(payJson.order.inventoryUpdated, true);
    assert.equal(payJson.order.clientName, "Test Buyer");

    const stockCheck = await query("SELECT stock FROM product_variants WHERE id = $1", [varId]);
    assert.equal(stockCheck.rows[0].stock, 2);

    // 4b. Over-stock order fails with HTTP 409 and keeps stock at 2
    const failOrderRes = await fetch(`${BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dbId: failOrderId,
        id: `ORD-${suffix}-FAIL`,
        total: 15000,
        location: "Lekki Phase 1",
        time: "Tomorrow - 12:00 PM",
        payment: "Card",
        items: [
          {
            id: `${prodId}-75cl-6`,
            productId: prodId,
            variantId: varId,
            name: "Test HTTP Drink",
            volume: "75cl",
            packSize: "6",
            price: 3000,
            qty: 5,
          },
        ],
      }),
    });
    assert.equal(failOrderRes.status, 201);

    const failPayRes = await fetch(`${BASE_URL}/api/admin/orders/${failOrderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: authCookie },
      body: JSON.stringify({ paymentStatus: true }),
    });
    assert.equal(failPayRes.status, 409);

    const stockAfterFail = await query("SELECT stock FROM product_variants WHERE id = $1", [varId]);
    assert.equal(stockAfterFail.rows[0].stock, 2);

    // 5. Admin FAQ CRUD roundtrip
    const faqCreate = await fetch(`${BASE_URL}/api/admin/faqs`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: authCookie },
      body: JSON.stringify({
        id: faqId,
        question: "Test HTTP FAQ?",
        answer: "Test HTTP Answer.",
        active: true,
      }),
    });
    assert.equal(faqCreate.status, 201);

    const faqDel = await fetch(`${BASE_URL}/api/admin/faqs/${faqId}`, {
      method: "DELETE",
      headers: { Cookie: authCookie },
    });
    assert.equal(faqDel.status, 200);
  } finally {
    await query("DELETE FROM faqs WHERE id = $1", [faqId]);
    await query("DELETE FROM store_orders WHERE id = ANY($1)", [[orderId, failOrderId]]);
    await query("DELETE FROM products WHERE id = $1", [prodId]);
    await query("DELETE FROM categories WHERE id = $1", [catId]);
    await query("DELETE FROM admin_audit_logs WHERE actor_user_id = $1 OR target_id = ANY($2)", [
      testAdminId,
      [faqId, orderId, failOrderId, prodId, catId, testAdminId],
    ]);
    await query("DELETE FROM admin_users WHERE id = $1", [testAdminId]);
  }
});

test("Minimum purchase rules & server-side price validation across products, Hero slides, and orders", async () => {
  const { signSessionToken, SESSION_COOKIE_NAME } = await import(
    "../lib/session-token.js"
  );
  const { query } = await import("../lib/db.js");
  const { hashPassword } = await import("../lib/password.js");

  const suffix = Date.now().toString(36);
  const testAdminId = `test-admin-mp-${suffix}`;
  const testAdminEmail = `test-admin-mp-${suffix}@liquido.com`;

  await query(
    `INSERT INTO admin_users (id, email, password_hash, name, is_active, is_super_admin, role_id)
     VALUES ($1, $2, $3, 'Min Price Test Admin', TRUE, TRUE, 'role-super-admin')`,
    [testAdminId, testAdminEmail, hashPassword("TestPass#2026")]
  );

  const token = await signSessionToken({
    sub: testAdminId,
    email: testAdminEmail,
    name: "Min Price Test Admin",
  });
  const authCookie = `${SESSION_COOKIE_NAME}=${token}`;
  const catId = `test-mp-cat-${suffix}`;
  const prodAId = `test-mp-prod-a-${suffix}`;
  const varAId = `test-mp-var-a-${suffix}`;
  const prodBId = `test-mp-prod-b-${suffix}`;
  const varBId = `test-mp-var-b-${suffix}`;
  const orderValidId = `test-mp-ord-ok-${suffix}`;
  const orderHeroId = `test-mp-ord-hero-${suffix}`;

  try {
    // 1. Seed category + option
    const catRes = await fetch(`${BASE_URL}/api/admin/categories`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: authCookie },
      body: JSON.stringify({
        id: catId,
        name: "Test Min Category",
        active: true,
        options: [{ name: "Test Min Option", active: true }],
      }),
    });
    assert.equal(catRes.status, 201);
    const optId = (await catRes.json()).category.options[0].id;

    // 2. Reject invalid minOrderQty (0)
    const invalidMinRes = await fetch(`${BASE_URL}/api/admin/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: authCookie },
      body: JSON.stringify({
        id: `test-mp-invalid-${suffix}`,
        name: "Invalid Min Product",
        categories: { id: catId },
        options: { id: optId },
        minOrderQty: 0,
        variants: [{ volume: "50cl", packSize: "1", price: 1000, stock: 10 }],
      }),
    });
    assert.equal(invalidMinRes.status, 400);

    // 3. Create Product A (minOrderQty: 6, price: 1500) and Product B (minOrderQty: 3, price: 2500)
    const createA = await fetch(`${BASE_URL}/api/admin/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: authCookie },
      body: JSON.stringify({
        id: prodAId,
        name: "Test Water Min 6",
        categories: { id: catId },
        options: { id: optId },
        isVisible: true,
        minOrderQty: 6,
        variants: [{ variantId: varAId, volume: "75cl", packSize: "1", price: 1500, stock: 50 }],
      }),
    });
    assert.equal(createA.status, 201);
    assert.equal((await createA.json()).product.minOrderQty, 6);

    const createB = await fetch(`${BASE_URL}/api/admin/products`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: authCookie },
      body: JSON.stringify({
        id: prodBId,
        name: "Test Soda Min 3",
        categories: { id: catId },
        options: { id: optId },
        isVisible: true,
        minOrderQty: 3,
        variants: [{ variantId: varBId, volume: "50cl", packSize: "1", price: 2500, stock: 50 }],
      }),
    });
    assert.equal(createB.status, 201);
    assert.equal((await createB.json()).product.minOrderQty, 3);

    // 4. Edit Product A minimum quantity 6 -> 4 and verify public /api/products reflects 4
    const patchA = await fetch(`${BASE_URL}/api/admin/products/${prodAId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", Cookie: authCookie },
      body: JSON.stringify({
        name: "Test Water Min 4",
        categories: { id: catId },
        options: { id: optId },
        isVisible: true,
        minOrderQty: 4,
        variants: [{ variantId: varAId, volume: "75cl", packSize: "1", price: 1500, stock: 50 }],
      }),
    });
    assert.equal(patchA.status, 200);
    assert.equal((await patchA.json()).product.minOrderQty, 4);

    const pubProds = await (await fetch(`${BASE_URL}/api/products`)).json();
    const fetchedA = pubProds.products.find((p) => p.id === prodAId);
    assert.equal(fetchedA?.minOrderQty, 4);

    // 5. Reject order below minimum (Product A qty=3 < 4)
    const belowMinA = await fetch(`${BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dbId: `test-mp-ord-fail1-${suffix}`,
        location: "Ikeja",
        time: "Tomorrow - 11:00 AM",
        payment: "Cash",
        items: [{ productId: prodAId, variantId: varAId, qty: 3, price: 1500 }],
      }),
    });
    assert.equal(belowMinA.status, 400);
    const errA = await belowMinA.json();
    assert.match(errA.error, /Minimum purchase quantity.*4/);

    // 6. Reject multi-item order where only Product B violates its minimum (qty=2 < 3)
    const belowMinB = await fetch(`${BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dbId: `test-mp-ord-fail2-${suffix}`,
        location: "Ikeja",
        time: "Tomorrow - 11:00 AM",
        payment: "Cash",
        items: [
          { productId: prodAId, variantId: varAId, qty: 4, price: 1500 },
          { productId: prodBId, variantId: varBId, qty: 2, price: 2500 },
        ],
      }),
    });
    assert.equal(belowMinB.status, 400);
    assert.match((await belowMinB.json()).error, /Minimum purchase quantity.*3/);

    // 7. Tampered frontend price & total ignored by server; authoritative prices + Ikeja delivery (3000) used
    // Expected: (4 * 1500) + (3 * 2500) + 3000 = 16500
    const okOrderRes = await fetch(`${BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dbId: orderValidId,
        id: `ORD-MP-${suffix}`,
        location: "Ikeja",
        time: "Tomorrow - 11:00 AM",
        payment: "Transfer",
        total: 50,
        items: [
          { productId: prodAId, variantId: varAId, qty: 4, price: 1 },
          { productId: prodBId, variantId: varBId, qty: 3, price: 2 },
        ],
      }),
    });
    assert.equal(okOrderRes.status, 201);
    const okOrder = (await okOrderRes.json()).order;
    assert.equal(okOrder.total, 16500);
    assert.equal(okOrder.items[0].price, 1500);
    assert.equal(okOrder.items[1].price, 2500);

    // 8. Hero slide order resolves authoritative configured price from site_config (`#2,000` -> 2000)
    const settingsRes = await (await fetch(`${BASE_URL}/api/store-info/settings`)).json();
    const firstSlide = settingsRes?.data?.hero?.slides?.[0];
    assert.ok(firstSlide?.id, "Expected at least one configured Hero slide");
    const { parsePrice } = await import("../lib/pricing.js");
    const expectedSlidePrice = parsePrice(firstSlide.price);
    assert.ok(expectedSlidePrice > 0);

    const heroOrdRes = await fetch(`${BASE_URL}/api/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dbId: orderHeroId,
        id: `ORD-HERO-${suffix}`,
        location: "Ikeja",
        time: "Tomorrow - 12:00 PM",
        payment: "Card",
        total: 1,
        items: [
          {
            id: `hero-${firstSlide.id}`,
            heroSlideId: firstSlide.id,
            name: firstSlide.adTitle,
            qty: Math.max(2, Number(firstSlide.minOrderQty || 1)),
            price: 1,
          },
        ],
      }),
    });
    assert.equal(heroOrdRes.status, 201);
    const heroOrder = (await heroOrdRes.json()).order;
    const heroQty = Math.max(2, Number(firstSlide.minOrderQty || 1));
    assert.equal(heroOrder.items[0].price, expectedSlidePrice);
    assert.equal(heroOrder.total, expectedSlidePrice * heroQty + 3000);
  } finally {
    await query("DELETE FROM store_orders WHERE id = ANY($1)", [[orderValidId, orderHeroId]]);
    await query("DELETE FROM products WHERE id = ANY($1)", [[prodAId, prodBId]]);
    await query("DELETE FROM categories WHERE id = $1", [catId]);
    await query("DELETE FROM admin_audit_logs WHERE actor_user_id = $1 OR target_id = ANY($2)", [
      testAdminId,
      [prodAId, prodBId, catId, testAdminId],
    ]);
    await query("DELETE FROM admin_users WHERE id = $1", [testAdminId]);
  }
});
