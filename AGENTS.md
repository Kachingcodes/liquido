# Liquido

Context for any AI agent or new team member working in this repository.

## Commands
- Dev: `npm run dev` (`next dev --turbopack`)
- Build: `npm run build` (must finish with zero errors)
- Lint: `npm run lint` (`next lint`, zero errors)
- Test: `npm test` (`node --test tests/*.test.mjs`, zero failures)

## Conventions
- Next.js `^16.1.1` (App Router, JavaScript/ESM via `jsconfig.json` `@/*`), React `^19.2.3`, Tailwind CSS v4.
- Database: Neon PostgreSQL via `pg` (`node-postgres`) only — **no Prisma**. Parameterized SQL (`$1, $2`) only.
- SQL boundary: SQL queries must ONLY exist in `lib/` and `app/api/` (and migration scripts in `scripts/`), never in client components (`"use client"`). All queries must follow the exact table and column names in `db/schema.sql`.
- Auth: `jose` HS256 JWT in `liquido_session` httpOnly cookie; passwords hashed with Node `crypto.scryptSync`.
- Money/stock: numeric/integer in SQL (`NUMERIC(12,2)` / `INTEGER`); stock updates must run inside `withTransaction` with `FOR UPDATE`.
- No secrets or raw DB credentials in logs or committed files.

## Architecture
- `app/` — Next.js App Router pages, storefront/admin components, and `/api/*` Route Handlers.
- `lib/` — Shared server helpers (`db.js` pool/transactions, `auth.js` JWT & password utilities).
- `db/` — `schema.sql` relational PostgreSQL schema.
- `scripts/` — Firestore backup, schema apply, repeatable migration, verification, and admin seeding scripts.
- `proxy.js` — Route protection middleware for `/admin/:path*`.

## Protected paths
- Existing UI layout, Tailwind styling, route paths, and Cloudinary integration — do not alter unless required by migration.
- `firebase/firebase.js`, `firebase/firebase-admin.js` — **read-only until Phase G verification passes**.
- `backups/` and `.env.local` — never commit or print secrets.

## Mistakes to avoid
- Never import Firebase or database drivers (`pg`) into client components (`"use client"`).
- Always query `bulk_orders` and `inquiries` consistently (avoid legacy mismatches like `bulkorders` / `contactMessages`).
- Never overwrite `sdlc/<slug>/` artifacts or `AGENTS.md` / `REVIEW.md` without user confirmation.

## Verifying your work
- Build: `npm run build` (must finish with exit code 0)
- Test: `npm test` (`node --test tests/*.test.mjs` — all green; never skip or weaken assertions; must not mutate production rows)
- Lint: `npm run lint` (zero errors)
- Migration parity: `node scripts/verify-migration.mjs` (0 count mismatches, 0 orphan FKs)
- Live workflow check: verify storefront, checkout, `pastOrders`, login, and admin CRUD screens in browser before removing Firebase

Run build, test, and lint before reporting any task complete, and paste the output. If a test fails, fix the code, not the test.

## Lifecycle work in progress
Per-change artifacts live in `sdlc/<change-slug>/` (currently `sdlc/firebase-to-postgres-migration/`). Before doing any work on a change, read its `WORKLOG.md` first: it holds the current state, the next action, every decision made so far, and the agreed conventions. Continue from its "Resume here" section, follow its decisions and conventions, and update it as you work. Then read `intent.md`, `spec.md` and `plan.md` before changing code for that change.
