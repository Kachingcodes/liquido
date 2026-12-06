# Execution: Firebase to PostgreSQL Migration

The runbook for taking this change from its current state to production and into maintenance. Any human or agent can follow it. Generated from the artifacts below; update it whenever one of them changes. Progress against these steps, plus all decisions and conventions, is tracked in `WORKLOG.md` in this folder. Log each completed step there.

Change slug: `firebase-to-postgres-migration` · Last updated: 2026-12-06 · Current stage: Execution (SDLC artifacts complete; ready for Phase A implementation)

---

## Artifact chain

| Stage | Artifact | Status | Owner | Approved by / date |
|---|---|---|---|---|
| Plan | [intent.md](./intent.md) | accepted | User | User / 2026-12-03 |
| Design | [spec.md](./spec.md) | accepted | User | User / 2026-12-03 |
| Build | [plan.md](./plan.md) | accepted | User | User / 2026-12-03 |
| Build | [AGENTS.md](../../AGENTS.md) (repo) | accepted | User | User / 2026-12-03 |
| Test | [test-plan.md](./test-plan.md) | accepted | User | User / 2026-12-03 |
| Deploy | [REVIEW.md](../../REVIEW.md) (repo) | accepted | User | User / 2026-12-03 |
| Deploy | [release.md](./release.md) | accepted | User | User / 2026-12-03 |
| Maintain | [monitoring.md](./monitoring.md) | accepted | User | User / 2026-12-06 |

---

## Supporting skills

| Skill | Location | Version / date | Stages it shaped |
|---|---|---|---|
| `sdlc` | `C:\Users\onyek\.gemini\config\skills\sdlc\SKILL.md` | repo-installed | Intake, Plan, Design, Build, Test, Deploy, Maintain, Execution |

Candidate skills / guardrails identified during intake and design:
- **SQL boundary & schema conformance** (SQL only in `lib/`, `app/api/`, `scripts/`, matching `db/schema.sql`, parameterized `$1, $2` only) · owner: User · needs hard guardrail: yes (enforced via `AGENTS.md` + `REVIEW.md` Security/Compliance pass)
- **Protected Firebase & production DB gate** (no edits/deletes to Firestore or `firebase/*` until Phase G passes and User authorizes; no destructive prod Neon SQL without User confirmation) · owner: User · needs hard guardrail: yes (enforced via `AGENTS.md` + `release.md`)

---

## Setup before implementation & automation starts

- [ ] Confirm `DATABASE_URL` in `.env.local` points to the target Neon database (and optionally provision a Neon dev/test branch for integration tests, or enforce `test-*` isolated IDs with cleanup).
- [ ] Add `AUTH_SECRET` (strong random secret) to `.env.local` and `/backups` to `.gitignore`.
- [ ] Verify Vercel project environment settings (`DATABASE_URL`, `AUTH_SECRET`, and `ADMIN_EMAILS` if used) prior to production deploy.
- [ ] Verify Vercel email alerts and Neon built-in monitoring notifications deliver to Product Owner prior to production cutover.
- [ ] Rehearse read-only Firestore backup (`Phase C`) and post-cutover Neon delta-export rollback packet (`Case 2` in `release.md`) before production cutover.

---

## Steps

Each phase is incremental and must pass its gate before advancing to the next phase:

1. **Phase A — Dependencies & Neon Connectivity (`R1`, `N5`)** · Agent · `plan.md` + `spec.md` → Install `pg` and `jose`, add `/backups` to `.gitignore`, create `.env.example`, `lib/db.js`, and `app/api/health/route.js` (returning `{ ok, dbTime }` without leaking credentials) → `GET /api/health` returns `200 { ok: true }`.
   - **Gate:** Health endpoint verified against Neon; `npm run lint` passes; User confirms advancing to Phase B.
2. **Phase B — Schema Apply (`R2`, `N4`, `N7`)** · Agent (with User approval) · `spec.md` → Create `db/schema.sql` (15 tables, FKs, `CHECK` constraints, `TEXT` PKs, indexes) and `scripts/apply-schema.mjs`; apply to Neon after User confirmation → All 15 tables verified in `information_schema`.
   - **Gate:** Product Owner approves running `apply-schema.mjs` against Neon; schema verified.
3. **Phase C — Firestore Backup, Migration & Parity (`R3`, `N4`)** · Agent (with User approval) · `db/schema.sql` + Firestore (`read-only`) → Create & run `scripts/backup-firestore.mjs` into `backups/<timestamp>/`; create & run idempotent `scripts/migrate-firestore-to-pg.mjs` (recording counts in `migration_log`); run read-only `scripts/verify-migration.mjs` → Timestamped backup + 0 count mismatches + 0 orphan FKs.
   - **Gate:** Backup verified complete; `verify-migration.mjs` reports 0 mismatches and intact customer/image/monetary/order integrity; running migration a second time inserts 0 duplicates.
4. **Phase D — Auth & Session Replacement (`R4`, `N1`, `N2`, `N3`)** · Agent · `spec.md` + `plan.md` → Create `lib/auth.js` (`scrypt` + `jose` HS256 JWT + `requireAdmin()`), `scripts/seed-admin.mjs` (preserve `NEXT_PUBLIC_ADMIN_EMAILS` / `ADMIN_EMAILS` and establish/reset admin password hashes), update `proxy.js`, `app/api/sessionLogin/route.js`, `app/api/sessionLogout/route.js`, `app/login/page.jsx`, and `app/admin/AdminSidebar.jsx` → Admin session login/logout works via Neon + JWT.
   - **Gate:** Unauthenticated `/admin/*` redirects to `/login`; valid login issues `liquido_session` httpOnly cookie; wrong password returns `401`.
5. **Phase E — Backend REST API Routes (`R5`–`R10`, `N1`, `N2`, `N4`)** · Agent · `spec.md` + `plan.md` → Implement all public `/api/*` endpoints and JWT-guarded `/api/admin/*` endpoints (with `requireAdmin()`, input validation, parameterized SQL, and `BEGIN ... COMMIT` + `FOR UPDATE` stock reduction in `/api/admin/orders/[id]`) → Complete API layer backing all 10 collections + `dashboard` aggregation.
   - **Gate:** `node --test tests/*.test.mjs` integration suite passes on both happy paths and failure cases (including `401` on admin APIs, `409` insufficient stock, and double-deduction prevention) without mutating production rows.
6. **Phase F — Frontend Switch (`R5`–`R10`, `N6`)** · Agent · `plan.md` + `test-plan.md` → Refactor all remaining storefront, checkout, context, and admin components/hooks (31 files) from Firestore SDK to `/api/*` fetch + immediate local UI updates + 30s polling on active admin screens (`orders`, `bulkorders`, `messages`, `dashboard`), fixing `BulkBookingModal.jsx` (`setErrors` -> `setError`) and `useDashboardData.js` collection bugs → Zero Firestore imports left in `app/` while `firebase/*` files remain read-only intact.
   - **Gate:** `npm test`, `npm run build`, and `npm run lint` all exit `0`; `REVIEW.md` Bugs/Security/Compliance pass has 0 `Important` findings.
7. **Phase G — Full Verification & Live Walkthrough (`R1`–`R12`, `N6`)** · Agent + Human · `test-plan.md` + `release.md` → Run automated suite (`build`, `test`, `lint`, `verify-migration.mjs`), perform live browser walkthrough of storefront, cart, checkout, `pastOrders`, login, and all admin CRUD screens (`npm run dev`), verify Vercel env vars and alert emails, and rehearse post-cutover delta export → Signed verification evidence logged in `WORKLOG.md`.
   - **Gate:** Product Owner (`User`) explicitly verifies live workflows and authorizes production deployment + cutover.
8. **Production Cutover & Post-Cutover Watch (`release.md`, `monitoring.md`)** · Human (deploy trigger) + Agent (read-only checks) · `release.md` + `monitoring.md` → Deploy to Vercel with production env vars; verify live `GET /api/health`, checkout, and admin login; monitor 7-day baseline per `monitoring.md` control bands while Firestore stays intact as fallback.
   - **Gate:** Production workflows verified live; Product Owner explicitly authorizes Phase H Firebase cleanup.
9. **Phase H — Firebase Dependency Removal (`R11`, `N3`)** · Agent (only after Product Owner authorization) · `plan.md` + `release.md` → Delete `firebase/firebase.js` and `firebase/firebase-admin.js`, uninstall `firebase` and `firebase-admin` from `package.json`, verify zero Firebase imports exist, and re-run `npm run build`, `npm test`, `npm run lint` → Firebase-free Next.js + Neon production codebase.

---

## Commands

```
dev:              npm run dev
build:            npm run build
test:             npm test                  # node --test tests/*.test.mjs (isolated test-* IDs or Neon test branch)
lint:             npm run lint
apply-schema:     node scripts/apply-schema.mjs
backup-firestore: node scripts/backup-firestore.mjs
migrate-data:     node scripts/migrate-firestore-to-pg.mjs
verify-migration: node scripts/verify-migration.mjs
seed-admin:       node scripts/seed-admin.mjs
deploy:           Vercel production deploy (requires User / Product Owner authorization)
rollback:         Case 1: vercel rollback / git revert <sha> (keep Firebase env vars)
                  Case 2 (post-cutover): snapshot Neon + export post-cutover delta -> reconcile to Firestore -> revert Vercel deploy
```

---

## Parallel work

- **Run at the same time (once `lib/db.js` and `lib/auth.js` exist in Phase E):**
  - Catalog APIs (`products`, `categories`, `delivery-fees`)
  - Orders APIs (`orders`, `bulk-orders`, atomic stock transaction)
  - Content & Leads APIs (`inquiries`, `testimonials`, `faqs`, `store-info`, `adverts/trusted`, `dashboard`)
- **Run at the same time (once Phase E APIs are ready in Phase F):**
  - Storefront home/contact/review components
  - Shop & checkout (`StoreContext`, `TopSide`, `Reviews`, `ReviewForm`, `CheckoutPage`)
  - Admin pages & dashboard hook
- **Run strictly in sequence:**
  - `Phase A` -> `Phase B` -> `Phase C` -> `Phase D` -> `Phase E` -> `Phase F` -> `Phase G` -> `Production Cutover` -> `Phase H`

---

## Human decision points

| Decision | Approver | Evidence they review |
|---|---|---|
| Authorize Phase B/C Neon schema & data migration | User (Product Owner) | `db/schema.sql`, verified `backups/<timestamp>/` export, dry/count check |
| Sign off Phase G verification & live walkthrough | User (Product Owner) | `npm run build`, `npm test`, `npm run lint`, `verify-migration.mjs` output, browser walkthrough confirmation |
| Authorize Vercel production deployment & cutover | User (Product Owner) | Phase G sign-off + Vercel env vars (`DATABASE_URL`, `AUTH_SECRET`) + Vercel/Neon alert test |
| Authorize Phase H Firebase removal (`firebase/*`, SDKs) | User (Product Owner) | Production verification on Neon + zero `5xx`/parity incidents |
| Triage post-cutover `2sigma`/`3sigma` alerts or rollback | User (Product Owner) | Incident `intent.md`, Vercel/Neon logs, read-only post-cutover Neon delta export |

---

## Automation roadmap

| Trigger | Starts | Automated now? |
|---|---|---|
| `intent.md` accepted | Design pass (`spec.md`) | Completed manually (2026-12-03) |
| `spec.md` accepted | Build planning (`plan.md` + `AGENTS.md`) | Completed manually (2026-12-03) |
| Build / Phase PR ready | Local verification (`build`, `test`, `lint`) + `REVIEW.md` review | Local agent checks (manual review gate) |
| `2sigma` / `3sigma` monitoring band breached | Read-only diagnostic + incident `intent.md` (+ delta export prep at `3sigma`) | Manual/semi-automated trigger; rollback/code changes always gated on User |

---

## Measurement

| Stage | Leading indicator | Lagging indicator |
|---|---|---|
| Plan (`intent.md`) | Inventory + `intent.md` completed and accepted (2026-12-03) | Zero scope rework after `spec.md` acceptance |
| Design (`spec.md`) | Schema + API contracts resolved before coding | Zero schema redesign needed during Phases C–F |
| Build (`plan.md` + `AGENTS.md`) | All 38 Firebase files mapped with clear SQL guardrails | Changed files match `plan.md` with zero SQL leaks to UI |
| Test (`test-plan.md`) | Automated `node --test` + `verify-migration.mjs` green per phase | Zero stock/monetary/auth regressions during Phase G walkthrough |
| Deploy (`release.md` + `REVIEW.md`) | All 5 approval gates respected; alerts & env vars verified pre-deploy | Zero lost post-cutover orders on cutover or rollback |
| Maintain (`monitoring.md`) | `GET /api/health` >= 99.9%; alert delivery tested pre-cutover | Every resolved incident has `lessons/` post-mortem + regression test |

---

## Unresolved questions

None — all open questions across Intake (`Q1`–`Q5`), Design (`Q6`–`Q10`), Build (`Q11`–`Q13`), Test (`Q14`–`Q16`), Deploy (`Q17`–`Q19`), and Maintain (`monitoring.md`) have been resolved by the Product Owner.
