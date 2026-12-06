# Work log: Firebase to PostgreSQL Migration

Change slug: `firebase-to-postgres-migration` · Started: 2026-11-25 · Last updated: 2026-12-06 11:25 by Antigravity
Source document: User migration brief (conversation — Firebase to PostgreSQL, 9 phases)

> Any agent opening this project: read this file first, then the "Conventions and guidelines" and "Decisions" sections, then the artifacts in this folder. Continue from "Resume here". Don't re-ask anything already answered below.

## Resume here
- **Stage:** Execution (all 8 SDLC planning/design/governance artifacts accepted; ready to implement Phase A)
- **Step:** Step 8 Finish — `monitoring.md` accepted and `EXECUTION.md` produced
- **In progress:** None — awaiting user go-ahead to begin Phase A (or commit SDLC artifacts first)
- **Next action:** Execute Phase A from `EXECUTION.md` (install `pg` and `jose`, add `AUTH_SECRET`, update `.gitignore`, create `.env.example`, `lib/db.js`, and `app/api/health/route.js`) once user confirms starting implementation
- **Waiting on:** User decision: commit SDLC artifacts now and/or start Phase A implementation

## How to continue without the sdlc skill
1. Stages run in order: Plan (intent.md), Design (spec.md), Build (plan.md + repo AGENTS.md), Test (test-plan.md), Deploy (release.md + repo REVIEW.md), Maintain (monitoring.md), then EXECUTION.md.
2. Each stage reads the accepted artifact before it. Never write a later artifact before the earlier one is accepted.
3. Fill in what is already known, then ask the user at most 5 numbered questions, each with a suggested default. Never invent answers. Mark gaps `UNRESOLVED` and carry them forward.
4. Show a short summary of each artifact and get the user's confirmation, then set `Status: accepted` with the approver and date.
5. Keep requirement IDs (R1, N1, ...) the same across spec.md, plan.md and test-plan.md.
6. Update this log after every round of answers, artifact change and decision.
7. Templates: `C:\Users\onyek\.gemini\config\skills\sdlc\templates\`. If they're not available, copy the heading structure of the artifacts already in this folder.

## Artifact status
| Artifact | Status | Approved by | Date |
|---|---|---|---|
| intent.md | accepted | User | 2026-12-03 |
| spec.md | accepted | User | 2026-12-03 |
| plan.md | accepted | User | 2026-12-03 |
| AGENTS.md (repo) | accepted (complete) | User | 2026-12-03 |
| test-plan.md | accepted | User | 2026-12-03 |
| REVIEW.md (repo) | accepted | User | 2026-12-03 |
| release.md | accepted | User | 2026-12-03 |
| monitoring.md | accepted | User | 2026-12-06 |
| EXECUTION.md | complete (ready) | User (derived from accepted chain) | 2026-12-06 |

## Conventions and guidelines
- **Stack and versions:** Next.js 15.1.1, React 19, Firebase ^12.2.1 (current), PostgreSQL (target), Neon (cloud), node-postgres (`pg`) or postgres.js, `jose` for JWT session cookies
- **Naming:** kebab-case for files; `snake_case` for PostgreSQL tables and columns; camelCase for JS variables
- **Code and docs style:** Follow existing project patterns; no Prisma; no unrelated UI/styling changes; complete file contents required for all changed files
- **Source of truth:** Repository (`c:\Users\onyek\My Projects\liquido`)
- **Policies in force:** Assumed baseline — no written security/compliance/accessibility policy provided
- **Supporting skills:** none
- **Approvers:** User (product owner) + product owner (named approver)
- **User preferences:** One phase at a time, wait for confirmation before moving on; complete code for every changed file; exact file paths always specified; no Prisma; no unrelated changes

## Decisions
| ID | Date | Decision | Reason | Decided by | Affects | Status |
|---|---|---|---|---|---|---|
| D1 | 2026-11-25 | Use `jose` + existing session-cookie pattern for auth replacement (not NextAuth) | Minimal change, no new frameworks, keeps existing httpOnly cookie architecture intact | User (via recommendation) | proxy.js, sessionLogin route, sessionLogout route | active |
| D2 | 2026-11-25 | Store `store_info` documents as JSONB in PostgreSQL | Easiest migration path for blob-style config data; can normalize later if needed | Defaulted | store_info tables | active |
| D3 | 2026-11-25 | Cloudinary stays — not migrated | All images already external; only the publicId/secureUrl strings in Firestore migrate | Defaulted | image storage | active |
| D4 | 2026-11-25 | Neon used for cloud PostgreSQL (account already exists) | User confirmed Neon account exists | User | Phase 2/8 setup | active (local-first superseded by D6) |
| D5 | 2026-11-25 | Firebase stays live and read-only until all replacements are tested | Do not delete any Firebase collections, auth users, or config | User brief Phase 9 | All phases | active |
| D6 | 2026-12-03 | Use existing Neon PostgreSQL directly via `DATABASE_URL` (supersedes local PG server setup) | User already provisioned Neon DB and configured `DATABASE_URL` | User | spec.md, plan.md, EXECUTION.md | active |
| D7 | 2026-12-03 | Confirm assumed security baseline, `admin_users` scrypt + setup/reset script, REST + 30s admin polling, and `pg` + `TEXT` PKs | Resolved spec.md C1, C2, C3 and policy compliance | User | spec.md, plan.md | active |

## Questions and answers
| # | Date | Stage | Question | Answer | Status |
|---|---|---|---|---|---|
| Q1 | 2026-11-25 | Intake | Who is the approver? | User + product owner | answered |
| Q2 | 2026-11-25 | Intake | Change slug? | firebase-to-postgres-migration (confirmed by default) | answered |
| Q3 | 2026-11-25 | Intake | Auth replacement approach? | A — `jose` JWT session cookies (`proceed`) | answered |
| Q4 | 2026-11-25 | Intake | store_info storage in PG? | JSONB (`proceed`) | answered |
| Q5 | 2026-11-25 | Intake | Neon account? | User has existing Neon account; `DATABASE_URL` added to `.env.local` | answered |
| Q6 | 2026-12-03 | Design | Assumed baseline security policy? | Confirmed: auth checks, validation, parameterized SQL, secrets hygiene, audit timestamps | answered |
| Q7 | 2026-12-03 | Design | Admin passwords (C1)? | `admin_users` table + secure hashing + setup/reset script preserving admin emails | answered |
| Q8 | 2026-12-03 | Design | Real-time `onSnapshot` replacement (C2)? | REST fetch + immediate local UI updates + 30s polling on active admin screens | answered |
| Q9 | 2026-12-03 | Design | Driver & PK type? | `pg` (node-postgres) + `TEXT` primary keys preserving Firestore IDs | answered |
| Q10 | 2026-12-03 | Design | Local PG vs Neon (C3)? | Target existing Neon PostgreSQL database directly; skip separate local PG install | answered |
| Q11 | 2026-12-03 | Build | Protected/frozen paths? | None beyond UI/styling/routes and `firebase/*` until verification | answered |
| Q12 | 2026-12-03 | Build | Test runner choice? | Built-in `node --test` (plus real workflow tests) | answered |
| Q13 | 2026-12-03 | Build | SQL guardrail in `AGENTS.md`? | SQL queries only in `lib/`, `app/api/` (and `scripts/`), matching `db/schema.sql` | answered |
| Q14 | 2026-12-03 | Test | UI/Browser verification? | Live browser walkthrough of storefront, checkout, past orders, login, and admin CRUD before removing Firebase | answered |
| Q15 | 2026-12-03 | Test | Neon test data isolation? | Separate Neon dev/test branch if available, else isolated test IDs with cleanup; never mutate/delete production rows | answered |
| Q16 | 2026-12-03 | Test | CI / Eval suite? | Local build/test/lint checks only (no GitHub Actions or separate `evals/` dir needed) | answered |
| Q17 | 2026-12-03 | Deploy | Production hosting & env vars? | Vercel; configure `DATABASE_URL`, `AUTH_SECRET`, and `ADMIN_EMAILS` (if required) securely before deploy | answered |
| Q18 | 2026-12-03 | Deploy | Release approver & gates? | User (Product Owner); explicit approval required for prod DB migration, prod deploy, and Firebase removal | answered |
| Q19 | 2026-12-03 | Deploy | Post-cutover rollback requirement? | Two-layer rollback approved; must export/reconcile any post-cutover Neon records so reverting code never loses data | answered |
| Q20 | 2026-12-06 | Maintain | Metrics & alerting sources? | Vercel Logs/Analytics + Neon monitoring dashboard + `GET /api/health` (no extra APM needed) | answered |
| Q21 | 2026-12-06 | Maintain | Pre-approved diagnostics & incident channel? | Read-only diagnostics, parity check, and post-cutover delta export allowed; Vercel email alerts + `lessons/` post-mortems + Product Owner triage | answered |

## Activity log
- 2026-11-25 14:00 · Antigravity · Session 1: Read all Firebase-related source files (25 files). Firebase inventory artifact produced.
- 2026-11-25 14:21 · Antigravity · Session 2: Resumed. Read remaining config sub-components (FAQs, HomeInfo, Adverts, storeinfo/*.jsx, useDashboardData). Completed inventory. WORKLOG.md created. intent.md draft in progress.
- 2026-12-03 19:42 · Antigravity · Session 3: Resumed after user confirmed `proceed`. Marked `intent.md` accepted (with Q3=`jose`, store_info=JSONB). Audited full repo for all Firebase references (38 files total, adding storefront components). Created minimal repo `AGENTS.md` and drafted `spec.md` with full PostgreSQL schema, API contracts, and Areas of Concern.
- 2026-12-03 19:48 · Antigravity · Session 3: User confirmed spec.md and resolved C1–C3 (targeting Neon directly via `DATABASE_URL`). Marked `spec.md` accepted, logged D6/D7, and drafted Stage 3 `plan.md` covering all 38 files across 8 verified phases (Phases A–H).
- 2026-12-03 19:50 · Antigravity · Session 3: Marked `plan.md` accepted, updated repo `AGENTS.md` with SQL boundary and conventions, and drafted Stage 4 `test-plan.md` using `node --test`, workflow integration tests, and migration parity checks.
- 2026-12-03 19:52 · Antigravity · Session 3: Marked `test-plan.md` accepted (with explicit stock failure, double-deduction, and live workflow requirements), finalized `AGENTS.md` verification block, and drafted Stage 5 `release.md` and `REVIEW.md`.
- 2026-12-03 21:00 · Antigravity · Session 3: Updated `release.md` with Vercel hosting/env gate and post-cutover Neon delta-export rollback procedure per user feedback; marked `release.md` and `REVIEW.md` accepted. Drafted Stage 6 `monitoring.md`.
- 2026-12-06 11:21 · Antigravity · Session 4: Resumed after restart. Verified `release.md` and `REVIEW.md` on disk, wrote `monitoring.md` draft, and reconciled `WORKLOG.md` `Resume here` block to Stage 6 (`monitoring.md` review).
- 2026-12-06 11:25 · Antigravity · Session 4: Updated `monitoring.md` with numeric thresholds, `409`/`401` exclusions, secret-free `/api/health` rule, and pre-cutover alert verification; marked `monitoring.md` accepted. Produced `EXECUTION.md` completing the full SDLC artifact chain.
