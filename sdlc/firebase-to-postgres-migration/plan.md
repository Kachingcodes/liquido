# Plan: Firebase to PostgreSQL Migration

Derived from: [intent.md](./intent.md) (accepted 2026-12-03), [spec.md](./spec.md) (accepted 2026-12-03) · Status: accepted (2026-12-03)
Accepted by: User · Higher-risk sign-off: User (2026-12-03 — data & auth migration)
Supporting skills: none

---

## Files that change

### Infrastructure, DB, Auth & Migration Scripts
| File | New / modified / deleted | Requirements covered |
|---|---|---|
| `package.json` | modified (add `pg`, `jose`, optional test runner; remove `firebase`, `firebase-admin` in final phase only) | R1, R4, R11 |
| `.gitignore` | modified (ignore `/backups`) | R3, N3 |
| `.env.example` | new (document `DATABASE_URL`, `AUTH_SECRET`, `ADMIN_EMAILS`, Cloudinary keys without secrets) | R1, R12, N3 |
| `db/schema.sql` | new (15-table PostgreSQL schema DDL, constraints, indexes) | R2, N4, N7 |
| `lib/db.js` | new (`pg` Pool singleton, `query()`, `withTransaction()`, Neon SSL config) | R1, N2, N4, N5 |
| `lib/auth.js` | new (`scrypt` hash/verify, `jose` JWT sign/verify, `requireAdmin()` guard) | R4, N1, N2, N3 |
| `scripts/backup-firestore.mjs` | new (non-destructive export of all Firestore collections to `backups/<timestamp>/`) | R3, N4 |
| `scripts/apply-schema.mjs` | new (runs `db/schema.sql` against `DATABASE_URL` and verifies tables) | R2 |
| `scripts/migrate-firestore-to-pg.mjs` | new (idempotent migration from Firestore/backup to Neon + `migration_log`) | R3, N4 |
| `scripts/verify-migration.mjs` | new (compares Firestore counts vs PostgreSQL counts + FK integrity checks) | R3, N4 |
| `scripts/seed-admin.mjs` | new (creates/resets `admin_users` records preserving `ADMIN_EMAILS` / `NEXT_PUBLIC_ADMIN_EMAILS`) | R4, N2 |

### API Routes & Middleware
| File | New / modified / deleted | Requirements covered |
|---|---|---|
| `proxy.js` | modified (replace `firebase-admin` `verifySessionCookie` with `jose` `verifySessionToken`) | R4, N1 |
| `app/api/health/route.js` | new (`GET` Neon DB connectivity check) | R1 |
| `app/api/sessionLogin/route.js` | modified (verify email/password via `admin_users` + `scrypt`, issue `jose` JWT cookie) | R4, N2 |
| `app/api/sessionLogout/route.js` | modified (clear `liquido_session` cookie cleanly; remove Firebase references) | R4 |
| `app/api/products/route.js` | new (`GET` visible products + variants + category/option metadata) | R5, N2 |
| `app/api/categories/route.js` | new (`GET` active categories + nested options) | R5, N2 |
| `app/api/delivery-fees/route.js` | new (`GET` active delivery locations & fees) | R5 |
| `app/api/faqs/route.js` | new (`GET` active FAQs) | R5 |
| `app/api/testimonials/route.js` | new (`GET` approved+visible reviews; `POST` new review submission) | R5, R6, N2 |
| `app/api/orders/route.js` | new (`POST` customer checkout order + items in transaction) | R6, N2, N4 |
| `app/api/bulk-orders/route.js` | new (`POST` customer bulk event booking) | R6, N2 |
| `app/api/inquiries/route.js` | new (`POST` ContactMsg & FAQ inquiry submissions) | R6, N2 |
| `app/api/store-info/[key]/route.js` | new (`GET` `settings`, `home_info`, `about_info` JSONB) | R5 |
| `app/api/adverts/trusted/route.js` | new (`GET` trusted advert images) | R5 |
| `app/api/admin/dashboard/route.js` | new (`GET` aggregated orders, bulk_orders, products, inquiries, testimonials) | R9, R10, N1 |
| `app/api/admin/products/route.js` & `[id]/route.js` | new (`GET`, `POST`, `PATCH`, `DELETE` products + variants) | R7, N1, N2 |
| `app/api/admin/categories/route.js`, `[id]/route.js`, `[id]/options/route.js`, `[id]/options/[optionId]/route.js` | new (full CRUD for categories and options) | R7, N1, N2 |
| `app/api/admin/orders/route.js` & `[id]/route.js` | new (`GET`, `PATCH` clientName/paymentStatus + `FOR UPDATE` stock decrement, `DELETE`) | R8, N1, N2, N4 |
| `app/api/admin/bulk-orders/route.js` & `[id]/route.js` | new (`GET`, `PATCH` paid/price/status, `DELETE`) | R9, N1 |
| `app/api/admin/inquiries/route.js` & `[id]/route.js` | new (`GET`, `PATCH` status, `DELETE`) | R9, N1 |
| `app/api/admin/testimonials/route.js` & `[id]/route.js` | new (`GET`, `PATCH` approved/isVisible, `DELETE`) | R9, N1 |
| `app/api/admin/delivery-fees/route.js` & `[id]/route.js` | new (`GET`, `POST`, `PATCH`, `DELETE`) | R9, N1 |
| `app/api/admin/faqs/route.js` & `[id]/route.js` | new (`GET`, `POST`, `PATCH`, `DELETE`) | R9, N1 |
| `app/api/admin/store-info/[key]/route.js` | new (`GET`, `PUT` JSONB section merge for `settings`, `home_info`, `about_info`) | R9, N1 |
| `app/api/admin/adverts/trusted/route.js` | new (`GET`, `POST`, `DELETE` trusted advert images) | R9, N1 |

### Frontend Components & Pages (31 files switching from Firebase SDK to `/api/*`)
| File | New / modified / deleted | Requirements covered |
|---|---|---|
| `app/login/page.jsx` | modified (POST `{ email, password }` to `/api/sessionLogin`) | R4, N6 |
| `app/admin/AdminSidebar.jsx` | modified (remove Firebase `signOut`, call `/api/sessionLogout`) | R4, N6 |
| `app/context/StoreContext.jsx` | modified (`GET /api/products`; safe `variantId`/cart item handling) | R5, N6 |
| `app/components/Hero.jsx` | modified (`GET /api/store-info/settings`) | R5, N6 |
| `app/components/Categories.jsx` | modified (`GET /api/categories` + `GET /api/products`) | R5, N6 |
| `app/components/Order.jsx` | modified (`GET /api/store-info/home_info`) | R5, N6 |
| `app/components/ChooseUs.jsx` | modified (`GET /api/store-info/home_info`) | R5, N6 |
| `app/components/Distance.jsx` | modified (`GET /api/store-info/home_info`) | R5, N6 |
| `app/components/Testimonials.jsx` | modified (`GET /api/testimonials`; ISO date handling) | R5, N6 |
| `app/components/Trusted.jsx` | modified (`GET /api/adverts/trusted`) | R5, N6 |
| `app/components/BulkBookingModal.jsx` | modified (`POST /api/bulk-orders`; fix `setErrors` -> `setError`) | R6, R10, N6 |
| `app/contact/AboutUs.jsx` | modified (`GET /api/store-info/about_info`) | R5, N6 |
| `app/contact/Contact.jsx` | modified (`POST /api/inquiries`) | R6, N6 |
| `app/contact/Frequent.jsx` | modified (`GET /api/faqs`, `POST /api/inquiries`) | R5, R6, N6 |
| `app/liquidostores/components/TopSide.jsx` | modified (`GET /api/categories`) | R5, N6 |
| `app/liquidostores/components/Reviews.jsx` | modified (`GET /api/testimonials`; ISO date handling) | R5, N6 |
| `app/liquidostores/components/ReviewForm.jsx` | modified (`POST /api/testimonials`) | R6, N6 |
| `app/checkout/CheckoutPage.jsx` | modified (`GET /api/delivery-fees`, `POST /api/orders`; `pastOrders` compatibility) | R5, R6, N6 |
| `app/admin/dashboard/hooks/useDashboardData.js` | modified (`GET /api/admin/dashboard` + 30s polling; fixes wrong collections) | R9, R10, N6 |
| `app/admin/orders/page.js` | modified (`/api/admin/orders` + 30s polling + immediate local updates) | R8, N6 |
| `app/admin/products/page.js` & `ProductForm.jsx` | modified (`/api/admin/products` & `/api/admin/categories`) | R7, N6 |
| `app/admin/bulkorders/page.js` | modified (`/api/admin/bulk-orders` + 30s polling + immediate local updates) | R9, N6 |
| `app/admin/messages/page.js` | modified (`/api/admin/inquiries` + 30s polling + immediate local updates) | R9, N6 |
| `app/admin/testimonials/page.js` | modified (`/api/admin/testimonials`) | R9, N6 |
| `app/admin/configuration/DeliveryFees.jsx` | modified (`/api/admin/delivery-fees`) | R9, N6 |
| `app/admin/configuration/Categories.jsx` | modified (`/api/admin/categories`) | R9, N6 |
| `app/admin/configuration/FAQs.jsx` | modified (`/api/admin/faqs`) | R9, N6 |
| `app/admin/configuration/storeinfo/HeroInfo.jsx`, `OrderInfo.jsx`, `ChooseInfo.jsx`, `DistanceInfo.jsx`, `AboutHeroInfo.jsx` | modified (`/api/admin/store-info/[key]`) | R9, N6 |
| `app/admin/configuration/storeinfo/TrustedAdvert.jsx` | modified (`/api/admin/adverts/trusted`) | R9, N6 |

### Final Firebase Removal (only after Phase 7 verification)
| File | New / modified / deleted | Requirements covered |
|---|---|---|
| `firebase/firebase.js` | deleted (only after verification passes) | R11, N3 |
| `firebase/firebase-admin.js` | deleted (only after verification passes) | R11, N3 |

---

## Order of work

Each phase must be verified before starting the next:

1. **Phase A — Dependencies & Neon Connectivity (covers R1, N5):** Install `pg` and `jose`, add `AUTH_SECRET` to `.env.local`, add `/backups` to `.gitignore`, create `lib/db.js` and `app/api/health/route.js`, create `.env.example`. Verify HTTP 200 `{ ok: true }` from Neon.
2. **Phase B — Schema Design Review & Apply (covers R2, N4, N7):** Finalize `db/schema.sql` and `scripts/apply-schema.mjs`, run against Neon, verify all 15 tables, FKs, constraints, and indexes exist.
3. **Phase C — Backup & Data Migration (covers R3, N4):** Create and run `scripts/backup-firestore.mjs` (saving full JSON snapshot locally before any migration), run `scripts/migrate-firestore-to-pg.mjs` (idempotent, transactional, logged to `migration_log`), run `scripts/verify-migration.mjs` to assert count parity and FK integrity.
4. **Phase D — Authentication Replacement (covers R4, N1, N2, N3):** Create `lib/auth.js` and `scripts/seed-admin.mjs`, run seed script to establish admin account(s) in `admin_users`, update `proxy.js`, `/api/sessionLogin`, `/api/sessionLogout`, `app/login/page.jsx`, and `app/admin/AdminSidebar.jsx`. Verify login, logout, and `/admin/*` protection.
5. **Phase E — Backend API Routes (covers R5–R10, N1, N2, N4):** Implement all public `/api/*` and JWT-guarded `/api/admin/*` routes, including `FOR UPDATE` stock transaction on order payment and `requireAdmin()` checks.
6. **Phase F — Frontend Refactoring (covers R5–R10, N6):** Switch storefront components, checkout, context, and all admin pages/hooks from Firestore SDK to `/api/*` calls (with 30s polling on admin `orders`, `bulkorders`, `messages`, `dashboard`), preserving exact UI, Tailwind classes, Cloudinary uploads, and `localStorage` behavior.
7. **Phase G — End-to-End Verification (covers R1–R12, N1–N7):** Test every public and admin workflow end to end against Neon, verify record counts and FK integrity, verify unauthorized `401` on admin APIs, verify `npm run build` and `npm run lint`.
8. **Phase H — Firebase Cleanup (covers R11, N3):** Remove `firebase/firebase.js`, `firebase/firebase-admin.js`, and uninstall `firebase` and `firebase-admin` from `package.json`; verify zero Firebase references remain and re-run `build`, `lint`, and smoke checks.

---

## Parallelization

- **Sequential backbone (must run in order):** Phase A (`lib/db.js`) -> Phase B (`db/schema.sql`) -> Phase C (backup + migrate + verify) -> Phase D (`lib/auth.js` + session routes) -> Phase E (API routes) -> Phase F (frontend switches) -> Phase G (full verification) -> Phase H (Firebase removal).
- **Independent work within Phase E (can be written in parallel once `lib/db.js` and `lib/auth.js` exist):**
  - Group 1: Public & Admin Catalog routes (`products`, `categories`, `delivery-fees`)
  - Group 2: Public & Admin Orders & Stock Transaction routes (`orders`, `bulk-orders`)
  - Group 3: Public & Admin Content/Leads routes (`inquiries`, `testimonials`, `faqs`, `store-info`, `adverts/trusted`, `dashboard`)
- **Independent work within Phase F (can be written in parallel once Phase E API routes exist):**
  - Group 1: Storefront home/contact/review components (`Hero`, `Categories`, `Order`, `ChooseUs`, `Distance`, `Testimonials`, `Trusted`, `AboutUs`, `Contact`, `Frequent`, `BulkBookingModal`)
  - Group 2: Shop & Checkout (`StoreContext`, `TopSide`, `Reviews`, `ReviewForm`, `CheckoutPage`)
  - Group 3: Admin pages (`orders`, `products`, `bulkorders`, `messages`, `testimonials`, `configuration/*`, `dashboard`)

---

## Risks

| Risk | What it could break | Mitigation |
|---|---|---|
| Partial or dirty Firestore references (dangling category/option IDs, empty numeric strings in `bulkOrders`, `storesorders.items[]` missing `variantId`) | Foreign key failures during migration or crashes on stock decrement | Coerce empty numbers to `NULL`, null out dangling FKs while retaining `*_name_snapshot` text, and match stock by `(product_id, volume, pack_size)` if `variant_id` is absent. |
| Timestamp format mismatch (`.seconds` / `.toDate()` on legacy UI components) | `pastOrders/page.js`, `Reviews.jsx`, or `orders/page.js` displaying "Invalid Date" or crashing | Normalize formatters in refactored components to parse ISO strings safely, while storing `{ date: { seconds: Math.floor(Date.now()/1000) } }` or compatible date handling for `localStorage("orders")`. |
| Connection exhaustion against Neon during Next.js HMR dev | `too many clients` error in development | Cache `pg.Pool` on `globalThis.__pgPool` in `lib/db.js` with sensible `max` pool size. |
| Inconsistent `active` vs `isVisible` check on category options | Storefront `Categories.jsx` vs `TopSide.jsx` showing different options | Keep both `active` and `is_visible` columns in `category_options` during migration so existing display filters keep identical behavior. |
| Removing Firebase before full verification | Inability to compare live Firebase behavior or re-run migration | Keep Firebase files, env vars, and `package.json` dependencies untouched until Phase G passes completely. |

**Riskiest step:** **Phase E/F Order Payment & Atomic Stock Deduction (`R8`) + Phase C Data Migration (`R3`)** — `storesorders` embeds `items[]` arrays whose entries may come from `MainPage.jsx` (lacking `variantId`) or `Hero.jsx` (`hero-*` synthetic items). Matching variants safely with row-level `FOR UPDATE` locks inside a transaction without breaking non-catalog hero items requires careful validation and dedicated verification.

---

## Alternatives considered

- **Prisma ORM:** Rejected — explicitly prohibited unless approved (`intent.md` constraint). Raw `pg` keeps dependencies minimal and SQL explicit.
- **NextAuth.js:** Rejected in Decision `D1` — existing httpOnly cookie middleware pattern already works cleanly; swapping verification to `jose` touches 4 auth files instead of 10+.
- **Client-side direct database queries / Firebase Data Connect:** Rejected — PostgreSQL requires server-side connections via Next.js Route Handlers so credentials and authorization stay strictly on the server.
- **Separate Local PostgreSQL Server first:** Rejected in Decision `D6` — user already provisioned Neon PostgreSQL and requested targeting it directly.

---

## Proof

| Requirement | Test or check that proves it |
|---|---|
| R1 | `GET /api/health` returns `200 { ok: true }` connected to Neon |
| R2 | `scripts/apply-schema.mjs` succeeds cleanly; `\dt` / `information_schema` shows all 15 tables + FKs + indexes |
| R3 | `backups/<timestamp>/` contains all exported collections; `scripts/verify-migration.mjs` reports 0 mismatches and 0 orphan errors; `migration_log` populated |
| R4 | Unauthenticated `GET /admin/dashboard` redirects to `/login`; `GET /api/admin/*` returns `401`; valid `POST /api/sessionLogin` sets `liquido_session` cookie and allows access; `POST /api/sessionLogout` revokes access |
| R5 | All public pages (`/`, `/shop`, `/liquidostores`, `/contact`) load products, categories, FAQs, testimonials, delivery fees, hero/home/about/trusted sections from Neon with zero console/network errors |
| R6 | Public checkout, bulk booking (`BulkBookingModal`), contact form, FAQ question, and review form insert rows in Neon and keep `pastOrders` / WhatsApp flows working |
| R7 | Admin can create/edit/delete categories, options, products, variants, and toggle `is_visible` with Cloudinary URLs persisted in Neon |
| R8 | Marking an order paid decrements `product_variants.stock` atomically, sets `inventory_updated = true`, prevents double-deduction, and returns `409` cleanly on insufficient stock without corrupting data |
| R9, R10 | Admin bulk orders, inquiries (both ContactMsg and FAQ), testimonials, delivery fees, FAQs, store info (`hero`, `home_info`, `about_info`), trusted adverts, and dashboard stats (`useDashboardData`) all read/mutate Neon accurately |
| R11 | `rg`/`Select-String` for `firebase` across codebase returns 0 matches; `npm run build` and `npm run lint` pass with exit code 0 |
| R12 | `.env.example` committed with placeholders only; `.env.local` holds Neon `DATABASE_URL` and `AUTH_SECRET` gitignored |
| N1–N7 | Auth `401` checks pass; SQL uses parameterized bindings; no secrets in logs or repo; `BEGIN/COMMIT` verified on stock & checkout transactions |

---

## Plan maintenance

If implementation departs from this plan, update this file in the same commit as the code.

---

## Measurement

- Leading: All 8 phases ordered without circular dependencies; `plan.md` accepted before `test-plan.md`.
- Lagging: Actual changed files match this table; zero unexpected schema changes during Phases E–G.
