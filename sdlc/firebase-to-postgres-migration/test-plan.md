# Test plan: Firebase to PostgreSQL Migration

Derived from: [spec.md](./spec.md) (accepted 2026-12-03), [plan.md](./plan.md) (accepted 2026-12-03) · Status: accepted (2026-12-03 by User)
Supporting skills: none

---

## Feedback loop

The agent runs these checks itself and iterates until all pass before human review:

| Check | Command | Passing looks like |
|---|---|---|
| Build | `npm run build` | Next.js production build completes with exit code `0`, zero module/syntax/import errors |
| Test | `npm test` (`node --test tests/*.test.mjs`) | All unit, auth, API workflow, and DB transaction tests pass with `0` failures and `0` skipped tests |
| Lint | `npm run lint` | ESLint (`next/core-web-vitals`) exits `0` with zero errors |
| Migration Verify | `node scripts/verify-migration.mjs` | Reports matching record counts across all 10 source collections and `0` orphan FK errors |
| Visual / E2E (UI flows) | Built-in browser / manual walkthrough against `npm run dev` | Existing layout/styling unchanged; storefront, cart, checkout, `pastOrders`, login, and all admin tabs work with zero console or 500 errors |

---

## Done-targets

- `npm run build` exits `0` cleanly (both before and after Phase H Firebase removal).
- `npm run lint` exits `0`.
- `npm test` (`node --test`) passes 100% of unit + application workflow integration tests covering auth, catalog/categories CRUD, checkout, atomic stock reduction (`FOR UPDATE` + insufficient-stock `409` failure + double-deduction guard), bulk orders, inquiries (`ContactMsg` + `FAQ`), testimonials, delivery fees, FAQs, store info config, and dashboard aggregation — running against a separate Neon dev/test branch if available, or strictly isolated `test-*` records with automatic cleanup (never modifying or deleting production records).
- `node scripts/verify-migration.mjs` confirms 1:1 record parity with Firestore backup/source, intact customer info, Cloudinary product images, order history, monetary precision (`NUMERIC(12,2)`), and valid foreign keys.
- Live browser E2E walkthrough passes across storefront, checkout, `pastOrders`, login, and all admin CRUD screens (build + automated tests alone do not close verification).
- Every `/api/admin/*` route rejects unauthenticated requests with HTTP `401`.
- Original Firestore data remains unmodified until all verification gates pass, after which zero Firebase references remain in source (`Select-String` / grep check returns 0 matches).

---

## Traceability

| Requirement | Test(s) / Verification | Type |
|---|---|---|
| R1 (Neon connectivity) | `GET /api/health` returns `200 { ok: true, dbTime }` in `tests/db-health.test.mjs` | integration |
| R2 (Schema & FKs) | `scripts/apply-schema.mjs` + schema inspection check verifying 15 tables, constraints, and indexes | integration |
| R3 (Backup & idempotent migration) | `scripts/backup-firestore.mjs` output check + running `migrate-firestore-to-pg.mjs` twice yields `0` duplicates + `scripts/verify-migration.mjs` count parity | integration |
| R4 (Admin auth & `jose` JWT) | `tests/auth-workflow.test.mjs`: `scrypt` hash/verify, valid login sets `liquido_session`, wrong password returns `401`, `/admin/*` redirects unauthenticated, logout clears cookie | unit + integration |
| R5 (Public catalog & config reads) | `tests/public-flows.test.mjs`: `GET` products (visible only + variants), categories+options, delivery-fees, faqs, approved testimonials, `store-info/[key]`, trusted adverts | integration |
| R6 (Public submissions) | `tests/public-flows.test.mjs`: checkout `POST /api/orders` inserts order + items + preserves `order_code`; `POST /api/bulk-orders`, `POST /api/inquiries` (both types), `POST /api/testimonials` persist with validation | integration |
| R7 (Admin catalog CRUD) | `tests/admin-catalog.test.mjs`: create/update/toggle-visibility/delete products, variants, categories, and options via `/api/admin/*` | integration |
| R8 (Order payment & atomic stock reduction) | `tests/orders-stock.test.mjs`: marking order paid decrements `product_variants.stock`, sets `inventory_updated = true`, rejects double-deduction, rolls back and returns `409` when stock `< qty` | integration (transaction) |
| R9 (Admin CRUD + config) | `tests/admin-content.test.mjs`: bulk-orders, inquiries, testimonials approval/visibility, delivery-fees, faqs, `store_info` JSONB merge, trusted adverts | integration |
| R10 (Bug fixes: dashboard & modal) | `tests/admin-content.test.mjs` asserts `/api/admin/dashboard` returns `bulkOrders` + `inquiries` counts (`BulkBookingModal.jsx` form validation tested in E2E) | integration + e2e |
| R11 (Firebase removal) | Repo scan for `"firebase"` returns `0` source matches + `npm run build` + `npm run lint` pass after Phase H | build + static check |
| R12 (Env separation & `.env.example`) | Static check verifying `.env.example` contains placeholders only and `.gitignore` excludes `.env*` and `/backups` | static check |
| N1 (Admin API auth guard) | `tests/auth-workflow.test.mjs`: every `/api/admin/*` handler returns `401` without valid `liquido_session` cookie | integration |
| N2 (SQL injection & password security) | Code check (parameterized `$1, $2` queries only; SQL confined to `lib/`, `app/api/`, `scripts/`) + injection-string test payloads | unit + static check |
| N3 (No secrets in logs/source) | Static scan ensures no private keys, `DATABASE_URL`, or `AUTH_SECRET` values are logged or committed | static check |
| N4 (Transaction safety) | `tests/orders-stock.test.mjs` & `verify-migration.mjs` assert rollback on partial failure and `0` silent skips | integration |
| N5 (Connection pooling) | `tests/db-health.test.mjs` verifies singleton `pg.Pool` reuse across repeated queries | unit + integration |
| N6 (UI/UX preservation) | Browser E2E walkthrough comparing rendered storefront, shop filters, cart, checkout, `pastOrders`, and all admin pages before/after | e2e / visual |
| N7 (Indexed queries) | Schema check verifies indexes exist on FK, visibility, and sort timestamp columns | integration |

---

## Bug fixes: test first

1. Reproduce the bug as a failing test in `tests/*.test.mjs`; confirm it fails for the expected reason.
2. Keep the test intact (do not edit or weaken assertions to make it pass).
3. Fix the underlying application code until the test passes cleanly.

*(Specifically applies to `R10` dashboard collection mismatches and any regressions found during Phase G testing.)*

---

## Protecting the loop

- Review rule in `REVIEW.md`: Reject any diff that weakens, skips (`t.skip`), or deletes a failing test during a fix task, or places SQL queries outside `lib/`, `app/api/`, and `scripts/`.
- Never mark Phase G verification complete unless all automated `node --test` suites, `npm run build`, `npm run lint`, and browser E2E walkthroughs pass after the final code edit.

---

## Evals (ongoing agent work)

Not applicable for a scheduled `evals/` benchmark suite: this is a scoped migration change on a small business storefront without continuous autonomous CI agent deployments. Regression coverage is maintained via the `node --test` suite (`tests/*.test.mjs`) and `scripts/verify-migration.mjs`.

---

## Measurement

- Leading: First-pass pass rate across `node --test`, `npm run build`, and `npm run lint` after each phase; `verify-migration.mjs` zero-error parity on first migration run.
- Lagging: Zero functional or data-integrity defects found after switching traffic to Neon; clean removal of Firebase SDKs with zero build/runtime errors.
