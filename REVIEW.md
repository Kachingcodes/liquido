# Review instructions

Applied to every code change and pull request, whether a human or an agent reviews it. Findings inform the decision; a human code owner approves the merge or phase completion. The agent that wrote a change never approves it.

## Passes

Run these passes and tag each finding with its pass:

- **Bugs**: logic errors, broken edge cases, race conditions (especially stock reduction `FOR UPDATE`, double-deduction prevention via `inventory_updated`, numeric/timestamp conversions, `BulkBookingModal` / `useDashboardData` fixes, and `localStorage` `pastOrders` compatibility).
- **Security**: SQL injection risks (any non-parameterized SQL), missing `requireAdmin()` auth checks on `/api/admin/*`, missing server-side validation on public `POST` routes, insecure password hashing, secrets or credentials logged or committed, or database/Firebase imports inside `"use client"` components.
- **Compliance**: change matches `sdlc/<slug>/spec.md`, `plan.md`, `test-plan.md`, and `AGENTS.md`:
  - No Prisma introduced.
  - SQL queries exist ONLY in `lib/`, `app/api/`, and `scripts/`, using exact `db/schema.sql` names.
  - Existing UI layout, Tailwind styling, route paths, and Cloudinary integration are preserved.
  - `firebase/*` and Firebase dependencies are NOT removed before Phase G verification sign-off.
  - No weakened, skipped, or deleted tests during a fix task.

## Severity

- **Important**: would break behavior, corrupt stock/order/monetary data, leak secrets/auth, or breach a compliance rule above. Must be resolved before phase sign-off or merge.
- **Nit**: style, naming, minor readability.

## Cap the nits

Report at most 5 nits per review; summarize any remaining nits as a count.

## Do not report

- Generated or ignored files under `.next/`, `node_modules/`, and `backups/`.
- Pure formatting rules already checked by `npm run lint`.

## Feedback into AGENTS.md

When a review flags the same mistake for the second time, add the correction to `AGENTS.md` under `Mistakes to avoid` in the same change. Also flag when a change makes `AGENTS.md` outdated.

## Tuning

Review these rules after completing Phase G verification and adjust if any pass missed a defect or produced noise.
