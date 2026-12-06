# Release: Firebase to PostgreSQL Migration

Derived from: [plan.md](./plan.md) (accepted 2026-12-03), [test-plan.md](./test-plan.md) (accepted 2026-12-03) · Status: accepted (2026-12-03 by User)
Release manager: User (Product Owner) · Change-management reference: not required (repository is source of truth)
Supporting skills: none

---

## Governing rule

The agent may prepare migrations, code changes, backups, and verification evidence up to the production and destructive-cleanup gates, and cannot pass them without explicit human authorization from the Product Owner (`User`).

---

## Approval gates

| Gate | Trigger (action or path) | Decision | Approver | Where enforced |
|---|---|---|---|---|
| Schema & data migration to production Neon | Running `scripts/apply-schema.mjs` or `scripts/migrate-firestore-to-pg.mjs` or any destructive SQL against production `DATABASE_URL` | block without explicit Product Owner approval and verified `backups/<timestamp>/` export | User (Product Owner) | `EXECUTION.md` + `WORKLOG.md` |
| Vercel env var readiness | Production deployment on Vercel | verify `DATABASE_URL`, `AUTH_SECRET`, and `ADMIN_EMAILS` (if required) are configured in Vercel environment settings prior to deploy | User (Product Owner) | Pre-deploy checklist |
| Production deployment | Deploying migrated build or cutting over production traffic on Vercel | block without release authorization | User (Product Owner) | Vercel / human release gate |
| Phase H Firebase removal | Deleting `firebase/*` or uninstalling `firebase` / `firebase-admin` | block until production verification passes AND Product Owner explicitly authorizes removal | User (Product Owner) | `AGENTS.md` protected paths + `REVIEW.md` |
| Core auth, DB, and test-loop edits | Edits to `lib/db.js`, `lib/auth.js`, `proxy.js`, `db/schema.sql`, or `tests/*.test.mjs` | require `REVIEW.md` Security + Compliance pass | User (Product Owner) | `REVIEW.md` |

---

## Environments and autonomy

| Environment | What the agent may do | Human gate |
|---|---|---|
| Development (`npm run dev` + local checks) | Edit code, run `npm run build`, `npm test`, `npm run lint`, run browser E2E walkthrough | None during coding; phase verification before advancing |
| Neon Dev/Test Branch (or Isolated `test-*` IDs) | Apply schema and run integration tests strictly isolated from production rows | Must never mutate or delete actual production rows |
| Production (Neon + Vercel) | Export read-only Firestore backup; run read-only `verify-migration.mjs`; prepare release checklist | Product Owner explicitly authorizes schema/migration execution, Vercel deployment, and Phase H Firebase removal |

---

## Pipeline

- **Hosting & CI/CD platform:** **Vercel** (`@vercel/analytics` active) with local pre-deploy verification gates (`npm run build`, `npm test`, `npm run lint`, `node scripts/verify-migration.mjs`, live browser walkthrough).
- **Read-only agent steps:** Run Firestore read-only export/backup, compare Firestore vs Neon counts, triage build/test/lint failures, summarize diffs against `REVIEW.md`.
- **Write steps:** Delivered per phase with complete file contents and exact paths; verified locally before advancing phases.
- **Environment separation & credentials:** Development/test credentials and production `DATABASE_URL` / `AUTH_SECRET` remain strictly separated across `.env.local` and Vercel environment settings; never logged or committed.

---

## Rollback

Because existing Firestore collections and Firebase Auth remain **untouched and live** until after full production verification and explicit Product Owner authorization:

### Case 1: Rollback before production cutover (or with zero post-cutover Neon writes)
1. Revert the deployment on Vercel (or run `git revert <migration-commit-sha>`) back to the last Firebase-backed commit.
2. Confirm existing `NEXT_PUBLIC_FIREBASE_*` and `FIREBASE_ADMIN_*` environment variables remain set in Vercel.

### Case 2: Rollback after production cutover (when new orders, product edits, or records exist in Neon)
Reverting application code alone MUST NOT discard or ignore post-cutover records created in Neon:
1. **Freeze & snapshot Neon first:** Create a pre-rollback Neon branch/snapshot (preserving Point-in-Time Recovery state) and export all post-cutover Neon rows created/updated since `<cutover_timestamp>` (`store_orders`, `store_order_items`, `bulk_orders`, `inquiries`, `testimonials`, `products`, `product_variants`, `categories`, `category_options`, `delivery_fees`, `faqs`, `site_config`, `trusted_adverts`) to timestamped JSON/SQL files.
2. **Reconcile post-cutover delta before resuming Firebase:** Backfill or replay the exported post-cutover orders, stock changes, and content updates into Firestore (or hold orders for admin reconciliation from the exported report) so zero customer orders or inventory updates are lost.
3. **Revert Vercel deployment:** Promote the previous Firebase-backed Vercel deployment (`vercel rollback` or `git revert <migration-commit-sha>`) only after Step 1 snapshot/export is verified complete.
4. **Verify continuity:** Confirm new storefront orders and admin screens read the reconciled data cleanly; retain the Neon recovery branch until post-mortem completes.

- **Last rehearsed:** Not yet rehearsed — Phase C backup/idempotency verification and pre-cutover delta-export rehearsal to be recorded in `WORKLOG.md` before production cutover.
- **Rehearsal cadence:** Once prior to production cutover on Vercel.

---

## Measurement

- Leading: All 5 approval gates respected without bypass; `backups/<timestamp>/` and Vercel env vars verified prior to deploy; zero `Important` findings remaining in `REVIEW.md`.
- Lagging: Zero lost post-cutover orders or inventory discrepancies on cutover or rollback; clean Firebase retirement after explicit Product Owner sign-off.
