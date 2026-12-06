# Intent: Firebase to PostgreSQL Migration

Author: User · Product owner: User + Product Owner · Status: accepted
Created: 2026-11-25 · Accepted: 2026-12-03 by User (product owner)
Source document: User migration brief (9-phase Firebase-to-PostgreSQL brief, conversation 2026-11-25)
Entry route: idea
Source of truth: repository (`c:\Users\onyek\My Projects\liquido`)
Supporting skills: none

---

## Problem

The Liquido application uses Firebase (Firestore + Firebase Auth) as its sole backend
database and authentication system. This creates the following pain points:

- **Cost and scalability ceiling:** Firebase's pricing model scales non-linearly; a
  relational database on Neon would be more predictable and cost-efficient at scale.
- **No relational integrity:** Firestore has no foreign keys, no transactions across
  collections, and no joins. Cross-collection references (`storesorders.items[].productId`
  → `products`) are soft string references with no enforcement, leading to silent data
  inconsistencies (e.g., the dashboard `useDashboardData.js` currently reads from two
  wrong collection names, so bulk orders and inquiries counts are always 0).
- **Rigid querying:** Firestore cannot filter or aggregate across fields without composite
  indexes, making it difficult to add reporting, search, or analytics.
- **Firebase vendor lock-in:** Authentication, session management, and all data operations
  depend on a single Google-owned platform with no self-hosted alternative.
- **Operational complexity:** Admin session cookies are verified via Firebase Admin SDK
  on every protected route. Removing Firebase as the dependency removes that coupling.

---

## Proposed Outcome

Replace Firestore with **Neon (PostgreSQL)** as the production database and replace
**Firebase Auth** with a JWT session-cookie system (`jose`) that replicates the existing
httpOnly cookie pattern — with zero visible change to the admin user experience.

After migration:

- All Firestore collections are stored in a relational PostgreSQL schema on Neon.
- All CRUD operations in admin and customer-facing pages run against PostgreSQL, not Firestore.
- Admin login/logout and route protection work identically to today, backed by `jose` JWTs
  instead of Firebase Admin session cookies.
- The application can be developed and tested locally against a local PostgreSQL database,
  then promoted to Neon for production.
- Firebase remains operational and unmodified until the new system is fully verified.
- Cloudinary continues to handle image storage (unchanged — not part of this migration).

---

## Affected Users and Systems

- **Users:** Admin user (sole authenticated user of the system); end customers (checkout,
  bulk booking, contact form, testimonials — all unauthenticated public flows).
- **Systems:**
  - Firestore (`liquido-99b05`) — source; kept live and read-only during migration
  - Firebase Auth — source; replaced by `jose` JWT session cookies
  - Firebase Admin SDK — removed after auth replacement is verified
  - Next.js application (`c:\Users\onyek\My Projects\liquido`) — modified throughout
  - Neon (PostgreSQL) — target cloud database
  - Local PostgreSQL — target development database
  - Cloudinary — **unchanged**; only the URLs it stores move from Firestore to PostgreSQL

---

## Constraints

- **No destructive Firebase changes:** Collections, auth users, and storage must not be
  deleted until the replacement is fully verified and signed off.
- **No Firebase dependencies removed early:** Firebase SDK stays in `package.json` until
  all replacements are tested.
- **No Prisma:** PostgreSQL access via `pg` (node-postgres) or `postgres.js` only.
- **No unrelated changes:** UI, routes, styling, and unrelated functionality must not be
  touched during this migration.
- **Complete code required:** Every file changed must be delivered in full, with its exact
  path specified.
- **Incremental, confirmed phases:** Each phase must be verified before the next begins.
- **Neon as production target:** Local PostgreSQL for development; Neon for cloud.
- **Data integrity:** All existing Firestore records must land in PostgreSQL. No silent
  skips. A migration log must be maintained.

---

## Out of Scope

- Firebase Storage migration — not applicable (Cloudinary handles all images; no Firebase
  Storage is used in this application).
- Firebase Cloud Functions — not used; nothing to migrate.
- Firebase Realtime Database — not used; nothing to migrate.
- Firebase Security Rules — not configured in codebase; not applicable.
- Customer account migration — there are no customer Firebase Auth accounts. The only
  Firebase Auth user is the admin.
- Cart and localStorage data — ephemeral client-side state; not server data.
- UI redesign, routing changes, or any feature additions beyond what is required to make
  the migrated system work identically to today.
- Switching to a new image CDN — Cloudinary stays.

---

## Success Criteria

1. All Firestore collection records have corresponding PostgreSQL rows (record counts match).
2. All cross-collection relationships are enforced as PostgreSQL foreign keys.
3. Admin login, session, and route protection work correctly with `jose` JWT cookies.
4. All CRUD operations in the admin panel (orders, products, bulk orders, messages,
   testimonials, delivery fees, FAQs, store configuration) function correctly against PostgreSQL.
5. All customer-facing flows (checkout, bulk booking, contact form, testimonials) write to
   PostgreSQL.
6. The application passes a full functional review with zero regression in existing features.
7. Firebase dependencies can be safely removed from `package.json` with no errors.
8. Local PostgreSQL schema is promoted to Neon and connectivity is verified.

---

## Open Questions

- [x] **Q3** — Auth approach: use `jose` JWT session cookies (recommended) or NextAuth Credentials? (owner: User) · Answered: `jose` JWT session cookies (confirmed 2026-12-03)
- [x] **D1 tentative** — `store_info` documents: store as JSONB columns in a `site_config` table (defaulted). Confirm or request normalisation. (owner: User) · Answered: JSONB confirmed (2026-12-03)

---

## Measurement

- Leading: Firebase inventory complete and accepted (✅ done 2026-11-25); intent.md accepted.
- Lagging: All 8 success criteria above verified; Firebase SDK removed from `package.json`;
  application running 100% on Neon with no Firebase calls.
