# Spec: Firebase to PostgreSQL Migration

Derived from: [intent.md](./intent.md) (accepted 2026-12-03) · Status: accepted (2026-12-03 by User)
Product owner: User + Product Owner · Technical sign-off (if high risk): User (2026-12-03)
Policies applied: assumed baseline (auth on admin endpoints, input validation, no secrets in logs, audit timestamps, parameterized queries)
Supporting skills: none

---

## Summary

Migrate the Liquido Next.js 16 application from Cloud Firestore and Firebase Authentication directly to the user's existing **Neon PostgreSQL** database using the `pg` (`node-postgres`) driver without Prisma. Replace Firebase SDK calls across all 38 source files (`firebase/firebase.js`, `firebase/firebase-admin.js`, `proxy.js`, and 35 files under `app/`) with Next.js REST API endpoints under `/api/*` (with immediate local state updates and 30-second polling on active admin views), replace Firebase Admin session cookies with `jose`-signed httpOnly JWT cookies backed by an `admin_users` table (`crypto.scryptSync` + setup/reset script), and back up and migrate all existing Firestore records idempotently while keeping Firebase intact and read-only until all workflows are verified.

---

## Functional Requirements

| ID | Requirement | Acceptance criterion (measurable) |
|---|---|---|
| R1 | Neon PostgreSQL environment configuration | Application connects directly to the user's existing Neon PostgreSQL database via `DATABASE_URL` in `.env.local` using `pg` Pool (`sslmode=require`); a health/connectivity check returns HTTP 200 `{ ok: true, dbTime }` without Prisma. |
| R2 | Relational PostgreSQL schema | All 10 Firestore collections/documents map to 14 normalized tables (plus `migration_log`), enforcing primary keys, foreign keys, `CHECK` constraints, `NOT NULL` where invariant, `JSONB` for `store_info` sections, and `TEXT` IDs preserving existing Firestore document IDs. |
| R3 | Repeatable, non-destructive data migration | One-time idempotent migration script reads all Firestore collections into PostgreSQL inside transactions (`ON CONFLICT DO NOTHING`), logs per-collection source vs inserted/skipped counts to `migration_log` and a local log file, backs up raw Firestore JSON before migrating, and leaves Firebase untouched. |
| R4 | Admin authentication & session management | `POST /api/sessionLogin` verifies email + password against `admin_users` (scrypt/bcrypt hash) and `ADMIN_EMAILS`, signs a 5-day `HS256` JWT via `jose`, and sets `liquido_session` (`httpOnly`, `sameSite: lax`, `secure` in prod). `proxy.js` verifies the JWT on `/admin/:path*`; `POST /api/sessionLogout` clears the cookie. |
| R5 | Public product catalog, categories & site configuration reads | `GET /api/products`, `GET /api/categories`, `GET /api/delivery-fees`, `GET /api/faqs`, `GET /api/testimonials`, `GET /api/store-info/[key]`, and `GET /api/adverts/trusted` return JSON matching existing component shapes from PostgreSQL without Firebase imports. |
| R6 | Public customer submissions | `POST /api/orders` (checkout), `POST /api/bulk-orders`, `POST /api/inquiries` (contact + FAQ questions), and `POST /api/testimonials` validate input server-side, persist to PostgreSQL, and return HTTP 201 with the created record (`id` preserved for localStorage `pastOrders`). |
| R7 | Admin product & category management | Protected `/api/admin/products` (`GET`, `POST`, `PATCH`, `DELETE`) and `/api/admin/categories` + `/api/admin/categories/[id]/options` support full CRUD, variant updates, visibility toggles, and Cloudinary image metadata (`publicId`, `secureUrl`). |
| R8 | Admin order & atomic inventory management | Protected `/api/admin/orders` (`GET`, `PATCH`, `DELETE`) updates `client_name`, deletes orders, and when transitioning `payment_status` to `true` for the first time (`inventory_updated = false`), atomically decrements `product_variants.stock` inside a `BEGIN ... COMMIT` PostgreSQL transaction with row locks (`FOR UPDATE`) and fails cleanly on insufficient stock. |
| R9 | Admin bulk orders, inquiries, testimonials, delivery fees, FAQs & store info CRUD | Protected `/api/admin/bulk-orders`, `/api/admin/inquiries`, `/api/admin/testimonials`, `/api/admin/delivery-fees`, `/api/admin/faqs`, `/api/admin/store-info`, and `/api/admin/adverts/trusted` support all existing admin mutations (`PATCH`, `POST`, `DELETE`) and dashboard reads. |
| R10 | Fix discovered collection-name bugs during migration | Admin dashboard hook (`useDashboardData.js`) queries unified PostgreSQL endpoints for `bulk_orders` and `inquiries` (fixing current mismatches `"bulkorders"` and `"contactMessages"`), and `BulkBookingModal.jsx` fixes `setErrors("")` -> `setError("")`. |
| R11 | Remove Firebase dependencies only after verification | Only after full functional verification passes against Neon are `firebase/firebase.js`, `firebase/firebase-admin.js`, `firebase`, and `firebase-admin` removed from the codebase and `package.json`, with `npm run build` and `npm run lint` succeeding with zero Firebase imports. |
| R12 | Environment separation & Neon readiness | `.env.local` keeps Neon `DATABASE_URL` and `AUTH_SECRET` strictly outside source control; deployment env template (`.env.example`) documents required production variables with no real secrets. |

---

## Non-Functional Requirements

| ID | Category | Requirement | Acceptance criterion |
|---|---|---|---|
| N1 | Security | Server-side authorization on all admin APIs | Every `/api/admin/*` route verifies a valid `liquido_session` JWT via a shared `requireAdmin()` helper and returns HTTP `401` when missing or invalid, independent of `proxy.js`. |
| N2 | Security | SQL injection prevention & password hashing | All `pg` queries use `$1, $2, ...` parameterized bindings; passwords use `crypto.scryptSync` with per-user random salt and `timingSafeEqual` (no plaintext or Firebase hash copy). |
| N3 | Security | No secrets or private keys in source or logs | Hardcoded Firebase API key and private-key debug `console.log` statements are eliminated once Firebase files are retired; `AUTH_SECRET` and `DATABASE_URL` live strictly in `.env*` files. |
| N4 | Data Integrity | Transaction safety & no silent record loss | Order stock reduction runs in an ACID transaction; migration logs every skipped/errored document ID and fails non-zero if any collection count mismatches without explicit explanation. |
| N5 | Reliability | Connection pooling for Next.js dev/serverless | `lib/db.js` uses a global-cached `pg.Pool` singleton in development to avoid exhausting connections on HMR and enables SSL when `sslmode=require` or in Neon production. |
| N6 | Compatibility | Zero unintended UI, styling, or route changes | All existing routes (`/`, `/shop`, `/liquidostores`, `/checkout`, `/pastOrders`, `/contact`, `/login`, `/admin/*`), Tailwind classes, Framer Motion animations, and Cloudinary rendering stay visually and behaviourally identical. |
| N7 | Performance | Indexed relational queries | Foreign keys, filter columns (`is_visible`, `active`, `approved`, `status`), and sort timestamps (`created_at DESC`, `ordered_at DESC`) have explicit B-tree indexes. |

---

## Design

### Components and responsibilities

1. **`lib/db.js`** — Singleton PostgreSQL `pg.Pool` wrapper exporting `query(text, params)` and `withTransaction(fn)`. Reads `process.env.DATABASE_URL`. Handles SSL config automatically when connecting to Neon (`sslmode=require`).
2. **`lib/auth.js`** — Exports `hashPassword`, `verifyPassword` (`node:crypto` `scrypt` + `timingSafeEqual`), `signSessionToken`, `verifySessionToken` (`jose` `SignJWT` / `jwtVerify` with `HS256` and `AUTH_SECRET`), `getSessionFromRequest`, and `requireAdmin` API guard.
3. **`proxy.js`** — Middleware protecting `/admin/:path*` using `verifySessionToken` from `lib/auth.js` (Edge-compatible via `jose`, zero Node-only `firebase-admin` dependency).
4. **API Route Handlers (`app/api/**`)** — Thin, validated JSON endpoints replacing direct browser Firestore SDK calls:
   - Auth: `/api/sessionLogin`, `/api/sessionLogout`
   - Health: `/api/health`
   - Public Storefront: `/api/products`, `/api/categories`, `/api/delivery-fees`, `/api/faqs`, `/api/testimonials`, `/api/orders`, `/api/bulk-orders`, `/api/inquiries`, `/api/store-info/[key]`, `/api/adverts/trusted`
   - Admin (JWT-guarded): `/api/admin/dashboard`, `/api/admin/products`, `/api/admin/products/[id]`, `/api/admin/categories`, `/api/admin/categories/[id]`, `/api/admin/categories/[id]/options`, `/api/admin/categories/[id]/options/[optionId]`, `/api/admin/orders`, `/api/admin/orders/[id]`, `/api/admin/bulk-orders`, `/api/admin/bulk-orders/[id]`, `/api/admin/inquiries`, `/api/admin/inquiries/[id]`, `/api/admin/testimonials`, `/api/admin/testimonials/[id]`, `/api/admin/delivery-fees`, `/api/admin/delivery-fees/[id]`, `/api/admin/faqs`, `/api/admin/faqs/[id]`, `/api/admin/store-info/[key]`, `/api/admin/adverts/trusted`
5. **SQL Schema & Seed Scripts (`db/` & `scripts/`)**:
   - `db/schema.sql` — DDL for all tables, constraints, and indexes.
   - `scripts/seed-admin.mjs` — Interactive/CLI script to create/update admin user credentials in `admin_users`.
   - `scripts/backup-firestore.mjs` — Exports all Firestore collections to timestamped JSON backups under `backups/` (gitignored).
   - `scripts/migrate-firestore-to-pg.mjs` — Repeatable migration reading Firestore (or JSON backup) and upserting/inserting idempotently into PostgreSQL, recording counts in `migration_log`.
   - `scripts/verify-migration.mjs` — Compares Firestore collection counts and sample field integrity against PostgreSQL row counts.
6. **Frontend Components (`app/**`)** — Existing client components refactored strictly at the data-fetching / mutation layer to call `fetch("/api/...")` instead of Firestore SDK functions (`getDocs`, `onSnapshot`, `addDoc`, `updateDoc`, `deleteDoc`, `runTransaction`).

### Data flow

**Admin Login Flow:**
`app/login/page.jsx` (`POST { email, password }` to `/api/sessionLogin`) -> server checks `ADMIN_EMAILS` whitelist & verifies password hash against `admin_users` -> signs 5-day `jose` JWT -> sets `liquido_session` httpOnly cookie -> redirects to `/admin/dashboard` -> `proxy.js` and `/api/admin/*` routes verify JWT via `jose.jwtVerify()`.

**Checkout & Atomic Stock Reduction Flow:**
1. Customer completes checkout in `CheckoutPage.jsx` -> `POST /api/orders` inserts `store_orders` (`payment_status = false`, `inventory_updated = false`) and `store_order_items` inside one DB transaction -> returns order object -> client stores copy in `localStorage("orders")` matching `app/pastOrders/page.js` format (`date.seconds` compatibility or normalized ISO handling) and opens WhatsApp.
2. Admin marks order paid in `app/admin/orders/page.js` -> `PATCH /api/admin/orders/[id]` with `{ paymentStatus: true }` -> inside `withTransaction`, server locks target `product_variants` rows (`FOR UPDATE`), checks `stock >= qty`, decrements stock, sets `payment_status = true` and `inventory_updated = true`, or rolls back and returns HTTP `409 Conflict` if stock is insufficient.

**Real-time Replacement Strategy:**
Components that previously used `onSnapshot` fetch initial state via `GET` on mount, update local React state immediately (or re-fetch) on successful mutations, and admin live views (`admin/orders`, `admin/bulkorders`, `admin/messages`, `useDashboardData.js`) poll on a configurable interval (default 30s) when visible.

### Interfaces and contracts

All endpoints return JSON `{ error: string }` on 4xx/5xx errors:
- `400 Bad Request`: missing/invalid fields (e.g. empty product name, invalid rating `< 1` or `> 5`, invalid JSON).
- `401 Unauthorized`: missing, expired, or invalid `liquido_session` cookie on `/api/admin/*`.
- `404 Not Found`: target `id` does not exist on `PATCH`/`DELETE`.
- `409 Conflict`: insufficient variant stock during payment-status stock deduction, or duplicate constraint violation.
- `500 Internal Server Error`: unexpected DB failure (never leaks credentials or stack traces to client).

Timestamps returned from JSON APIs are ISO-8601 strings; where legacy UI components call `.toDate()` or read `.seconds` (e.g., `pastOrders/page.js`, `Reviews.jsx`, `admin/orders/page.js`), the API response or client formatter handles ISO strings cleanly without crashing.

### Data model (PostgreSQL Schema)

All IDs use `TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text` so migrated Firestore document IDs (20-char alphanumeric strings) are preserved verbatim and all existing soft references and URL query parameters (`?categoryId=...&optionId=...`) remain valid.

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Admin users (replaces Firebase Auth for admin login)
CREATE TABLE admin_users (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Categories (replaces `categories`)
CREATE TABLE categories (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Category options (replaces subcollection `categories/{id}/options`)
CREATE TABLE category_options (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_category_options_category_id ON category_options(category_id);

-- 4. Products (replaces `products`)
CREATE TABLE products (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  option_id TEXT REFERENCES category_options(id) ON DELETE SET NULL,
  category_name_snapshot TEXT,
  option_name_snapshot TEXT,
  image_public_id TEXT,
  image_secure_url TEXT,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_products_option_id ON products(option_id);
CREATE INDEX idx_products_visible_name ON products(is_visible, name);

-- 5. Product variants (normalized from `products.variants[]`)
CREATE TABLE product_variants (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  volume TEXT NOT NULL DEFAULT '',
  pack_size TEXT DEFAULT '',
  price NUMERIC(12, 2) NOT NULL CHECK (price >= 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_product_variants_product_id ON product_variants(product_id);

-- 6. Delivery fees (replaces `deliveryFees`)
CREATE TABLE delivery_fees (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL UNIQUE,
  fees NUMERIC(12, 2) NOT NULL CHECK (fees >= 0),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Store orders (replaces `storesorders`)
CREATE TABLE store_orders (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_code TEXT NOT NULL, -- preserves checkout Date.now().toString() `id`
  total NUMERIC(12, 2) NOT NULL CHECK (total >= 0),
  ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  location TEXT NOT NULL,
  delivery_time TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  client_name TEXT NOT NULL DEFAULT '',
  payment_status BOOLEAN NOT NULL DEFAULT FALSE,
  inventory_updated BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_store_orders_ordered_at ON store_orders(ordered_at DESC);
CREATE INDEX idx_store_orders_order_code ON store_orders(order_code);

-- 8. Store order items (normalized from `storesorders.items[]`)
CREATE TABLE store_order_items (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  order_id TEXT NOT NULL REFERENCES store_orders(id) ON DELETE CASCADE,
  product_id TEXT REFERENCES products(id) ON DELETE SET NULL,
  variant_id TEXT REFERENCES product_variants(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  volume TEXT DEFAULT '',
  pack_size TEXT DEFAULT '',
  unit_price NUMERIC(12, 2) NOT NULL CHECK (unit_price >= 0),
  qty INTEGER NOT NULL CHECK (qty > 0),
  image_public_id TEXT,
  image_secure_url TEXT
);
CREATE INDEX idx_store_order_items_order_id ON store_order_items(order_id);
CREATE INDEX idx_store_order_items_product_id ON store_order_items(product_id);

-- 9. Bulk orders (replaces `bulkOrders`)
CREATE TABLE bulk_orders (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  event_type TEXT NOT NULL,
  event_date TEXT NOT NULL,
  setup_time TEXT DEFAULT '',
  location TEXT NOT NULL,
  guests INTEGER,
  drinks TEXT DEFAULT '',
  chilled_drinks TEXT DEFAULT '',
  notes TEXT DEFAULT '',
  price NUMERIC(12, 2) CHECK (price IS NULL OR price >= 0),
  paid BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_bulk_orders_created_at ON bulk_orders(created_at DESC);

-- 10. Inquiries (replaces `Inquiries`)
CREATE TABLE inquiries (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  type TEXT NOT NULL CHECK (type IN ('ContactMsg', 'FAQ')),
  name TEXT DEFAULT '',
  contact TEXT DEFAULT '',
  social TEXT DEFAULT '',
  message TEXT DEFAULT '',
  question TEXT DEFAULT '',
  answer TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_inquiries_created_at ON inquiries(created_at DESC);

-- 11. Testimonials (replaces `testimonials`)
CREATE TABLE testimonials (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  name TEXT NOT NULL,
  phone TEXT DEFAULT '',
  email TEXT DEFAULT '',
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review TEXT NOT NULL,
  approved BOOLEAN NOT NULL DEFAULT FALSE,
  is_visible BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_testimonials_visible ON testimonials(approved, is_visible, created_at DESC);

-- 12. FAQs (replaces `faqs`)
CREATE TABLE faqs (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 13. Site configuration blobs (replaces `store_info/settings`, `home_info`, `about_info`)
CREATE TABLE site_config (
  key TEXT PRIMARY KEY, -- 'settings' | 'home_info' | 'about_info'
  data JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 14. Trusted adverts (replaces subcollection `store_info/adverts/trusted`)
CREATE TABLE trusted_adverts (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  public_id TEXT NOT NULL,
  secure_url TEXT NOT NULL,
  original_filename TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_trusted_adverts_created_at ON trusted_adverts(created_at ASC);

-- 15. Migration audit log
CREATE TABLE migration_log (
  id SERIAL PRIMARY KEY,
  run_id TEXT NOT NULL,
  collection_name TEXT NOT NULL,
  source_count INTEGER NOT NULL,
  inserted_count INTEGER NOT NULL,
  skipped_count INTEGER NOT NULL,
  error_count INTEGER NOT NULL DEFAULT 0,
  notes JSONB DEFAULT '{}'::jsonb,
  migrated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### UI / UX

Not applicable for UI/UX changes: existing visual components, routes, styling, and user flows remain unchanged per `intent.md` constraints. Only internal state loading/saving changes from Firebase SDK calls to `/api/*` HTTP calls. Note: `admin/login` retains email + password inputs and submits directly to `/api/sessionLogin`.

### Integration with the existing system

- **Cloudinary:** Unchanged. Client components continue uploading images directly to Cloudinary (`NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `liquido_products`, `liquido_page`, `liquido_trusted`, `hero`) and persist `publicId`/`secureUrl` via the new `/api/admin/*` endpoints.
- **Cart & `localStorage`:** Cart stays in `localStorage("cart")`. Past orders continue saving to `localStorage("orders")` with fields expected by `app/pastOrders/page.js`.
- **Hero "Order now" edge case:** `Hero.jsx` currently passes `{ id: "hero-...", price, quantity: 1 }` without `variantId` or `productId` to `addToCart`. Migration must ensure `StoreContext.jsx` / `POST /api/orders` handles items with `product_id = NULL` (`ON DELETE SET NULL`) cleanly during checkout and stock reduction.

---

## Policy Compliance

| Policy (Assumed Baseline) | How the design satisfies it | Status |
|---|---|---|
| Authentication on every admin endpoint | `proxy.js` checks `liquido_session` JWT on `/admin/:path*`, AND every `/api/admin/*` route enforces `requireAdmin()` server-side. | compliant (confirmed 2026-12-03) |
| Input validation on external endpoints | Every `POST`/`PATCH` route validates required strings, numeric bounds (`>= 0`, `1..5` rating), and allowed enums before SQL execution. | compliant |
| No sensitive data in logs | Remove private-key console logs and hardcoded Firebase keys; never log passwords, JWTs, or `DATABASE_URL`. | compliant |
| Audit events / timestamps on state changes | Schema includes `created_at` / `updated_at` timestamps plus `inventory_updated` and `migration_log` audit table. | compliant |
| Parameterized queries | All `pg` calls strictly pass `$1, $2` parameter arrays; zero string concatenation of user input in SQL. | compliant |

---

## Areas of Concern

| # | Concern (contradiction, risk or unmet intent) | Policy owner | Resolution | Status |
|---|---|---|---|---|
| C1 | **Admin password migration:** Firebase Auth does not permit migrating existing user passwords directly into PostgreSQL without Firebase hash-export parameters, and blindly copying hashes violates Phase 6 rules. | User (Product Owner) | Seed `admin_users` using `scripts/seed-admin.mjs` (`crypto.scryptSync` + per-user salt), preserving existing admin emails (`NEXT_PUBLIC_ADMIN_EMAILS`/`ADMIN_EMAILS`) and allowing password establishment/reset. | resolved (2026-12-03) |
| C2 | **Replacing Firestore `onSnapshot` real-time listeners:** PostgreSQL does not provide push listeners to client browsers out of the box (`admin/orders`, `admin/bulkorders`, `admin/messages`, `useDashboardData`, `DeliveryFees`, `Categories`, `FAQs`, `TopSide`, `AboutUs`). | User (Product Owner) | Replace with standard REST `fetch` + immediate local state updates on mutations, plus 30-second polling on active admin screens (`orders`, `bulkorders`, `messages`, `dashboard`). | resolved (2026-12-03) |
| C3 | **Database environment:** Earlier brief mentioned local PostgreSQL + pgAdmin first, then Neon, while user already provisioned Neon and configured `DATABASE_URL`. | User (Product Owner) | Target the existing Neon PostgreSQL database directly via `DATABASE_URL` in `.env.local` (skip local PostgreSQL server setup; keep credentials strictly in env vars). | resolved (2026-12-03) |
| C4 | **Soft references & legacy dirty data in Firestore:** `products` may reference deleted categories/options, `storesorders.items[]` may lack `variantId` (e.g., `MainPage.jsx` omits `variantId`; `Hero.jsx` uses synthetic `hero-*` IDs), and `guests` or `price` in `bulkOrders` may be strings or empty strings. | User (Technical Sign-off) | Migration script coerces numeric fields safely (`NULL` when empty), nulls out dangling FKs while preserving `*_name_snapshot` text, and matches variants by `(product_id, volume, pack_size)` if `variant_id` is absent. | proposed in design |
| C5 | **Known codebase bugs:** `useDashboardData.js` reads wrong collections (`bulkorders`, `contactMessages`), `BulkBookingModal.jsx` calls `setErrors("")` (undefined), and `Categories.jsx` (public) checks `option.isVisible !== false` while `TopSide.jsx` checks `option.active !== false`. | User (Product Owner) | Fix collection-name mismatches during API switch (`R10`); store both `active` and `is_visible` on `category_options` (or unify) so storefront behaviour is preserved; fix `setError("")` in `BulkBookingModal.jsx`. | proposed in design |

---

## Open Questions Carried from intent.md

- [x] **Q3** — Auth approach (`jose` vs NextAuth) · answered: `jose` JWT session cookies (`proceed`, 2026-12-03)
- [x] **D1 tentative** — `store_info` as JSONB · answered: JSONB in `site_config` table (`proceed`, 2026-12-03)

---

## Measurement

- Leading: time from `intent.md` acceptance (2026-12-03) to `spec.md` acceptance.
- Lagging: edits required to `spec.md` after `plan.md` is finalized; zero schema rework needed during Phase 4 data migration.
