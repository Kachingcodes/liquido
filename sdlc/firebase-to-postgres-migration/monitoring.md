# Monitoring: Firebase to PostgreSQL Migration

Derived from: [intent.md](./intent.md) success criteria (accepted 2026-12-03), [release.md](./release.md) (accepted 2026-12-03) · Status: accepted (2026-12-06 by User)
Service owner: User (Product Owner) · On call: User (Product Owner)
Supporting skills: none

---

## Principle

Detection stays deterministic: health checks, parity scripts, Vercel runtime error rates, and Neon metrics evaluate fixed, measurable thresholds with zero model involvement. Automated diagnostics and post-cutover exports are strictly **read-only** and cannot modify or delete production records. Health checks (`/api/health`) must never expose database credentials, connection strings, hostnames, or sensitive environment details.

---

## Metrics

| Metric | Source | Baseline / Healthy | Why it matters |
|---|---|---|---|
| API & App 5xx error rate | Vercel Runtime Logs / Analytics | `< 0.5%` (7d cutover window, then rolling 30d) | Catches broken API routes, unhandled exceptions, or SSR crashes after cutover |
| API response latency | Vercel Runtime Logs / Analytics | `p95 <= 400ms` (excl. cold start), `p99 <= 1200ms` | Detects slow SQL queries, missing indexes, or connection bottlenecks |
| Checkout success rate (`POST /api/orders`) | Vercel Logs (`201` vs unexpected `5xx`/`400` server errors) | `>= 99%` technical success (excl. client empty-cart cancels) | Protects customer revenue and order capture reliability |
| Neon availability & pool health | `GET /api/health` + Neon Monitoring | `100%` HTTP `200 { ok: true }`, latency `< 300ms` | Detects `pg.Pool` exhaustion, SSL errors, or Neon compute stalls without leaking secrets |
| Unexpected DB / transaction errors | Vercel Logs (`500` on `/api/orders`, `/api/admin/orders/[id]`) | `0` unexpected DB errors (`409` insufficient stock & `401` unauthenticated excluded) | Distinguishes expected business validation (`409`/`401`) from genuine DB failures |
| Migration parity drift (pre-Phase H) | `node scripts/verify-migration.mjs` (read-only) | `0` count mismatches, `0` orphan FKs | Ensures Firestore and Neon remain consistent until Firebase retirement is authorized |

---

## Control bands and response tiers

Concrete numeric thresholds (rolling 30-day baseline after an initial 7-day post-cutover baseline; Western Electric rules for slow drift):

```yaml
metric: api_health_checkout_and_neon
baseline: rolling_30d # 7d initial cutover baseline
rules: western_electric
exclusions:
  - http_409_insufficient_stock  # legitimate business rejection, not a system failure
  - http_401_unauthorized        # expected auth protection response
tiers:
  1sigma_warning:
    thresholds:
      - api_5xx_rate >= 0.5% and < 1.5%
      - api_p95_latency_ms > 400 and <= 800
      - unexpected_db_errors == 1..2 in 1h
    action: log
  2sigma_elevated:
    thresholds:
      - api_5xx_rate >= 1.5% and < 3.0%
      - api_p95_latency_ms > 800 and <= 1500
      - checkout_success_rate < 99.0% and >= 95.0%
      - unexpected_db_errors >= 3 and < 10 in 1h
      - health_check_non_200 == 1..2 consecutive probes
    action: diagnose
    tools: "read-only" # inspect Vercel logs, GET /api/health, read-only verify-migration.mjs
  3sigma_critical:
    thresholds:
      - api_5xx_rate >= 3.0%
      - api_p95_latency_ms > 1500
      - checkout_success_rate < 95.0%
      - unexpected_db_errors >= 10 in 1h OR any transaction corruption suspected
      - health_check_non_200 >= 3 consecutive probes OR Neon unavailable > 2 min
    action: propose
    routes: [pull_request, runbook:post-cutover-delta-export, runbook:rollback-proposal] # Product Owner approval required before deploy/rollback
```

---

## Trigger layer

- **Sources:** Vercel Logs/Analytics + Vercel email alerts, Neon built-in monitoring dashboard alerts, and read-only `GET /api/health` / `node scripts/verify-migration.mjs` checks.
- **Pre-cutover alert verification gate:** Verify prior to Vercel production cutover that Vercel email alerts and Neon alerts actually deliver to the Product Owner's inbox.
- **Agent execution boundary:** Automated diagnostics and post-cutover data exports run strictly **read-only** with zero write/delete permissions on production Neon rows. Production code changes, deployments, rollbacks, and destructive database operations require explicit Product Owner (`User`) approval.

---

## Closing the loop

1. When a `2sigma` or `3sigma` threshold is breached, the diagnosing agent writes an incident intent under `sdlc/<YYYY-MM>-<incident-slug>/intent.md` with exact log evidence, HTTP metrics, Neon status, and root-cause analysis.
2. **User (Product Owner)** serves as incident decision-maker and triages every significant finding: **fix now**, **schedule**, or **dismiss** (dismissals tune thresholds).
3. Every resolved incident documents its root cause in `lessons/<YYYY-MM>-<slug>.md` and adds an appropriate regression test in `tests/*.test.mjs` (bug-fix test-first rule per `test-plan.md`).

---

## Pre-approved runbooks

| Runbook | When the agent may trigger it | Approved by |
|---|---|---|
| Read-only health & parity diagnostic (`GET /api/health`, `node scripts/verify-migration.mjs`, Vercel/Neon log review) | Automatically on `2sigma` or `3sigma` breach (strictly read-only; no prod DB mutations) | User (Product Owner) (2026-12-06) |
| Read-only post-cutover Neon delta export (export rows created/updated since `<cutover_ts>` to prepare rollback packet) | Automatically on `3sigma` outage when preparing a rollback decision packet (strictly read-only; no Neon/Firebase/code changes) | User (Product Owner) (2026-12-06) |
| Production code change, Vercel deploy, rollback (`git revert` / Vercel rollback + Firestore reconciliation), or destructive DB action | **Never auto-triggered** — requires explicit Product Owner approval per `release.md` | User (Product Owner) (2026-12-06) |

---

## Incident channel

- **Channel:** Vercel email alerts + repository incident records / `lessons/` folder · Agent participates only via repository files and explicit user prompts (`no` autonomous external postings).
- **Post-mortems:** Stored in `lessons/<YYYY-MM>-<slug>.md` with documented root cause, timeline, impacted orders/records (if any), and linked regression test.

---

## Measurement

- Leading: `100%` alert delivery verification before cutover; time from `2sigma`/`3sigma` breach to structured diagnosis (`intent.md`); `GET /api/health` availability `>= 99.9%` over first 14 days without exposing any secret/credential fields.
- Lagging: Checkout technical success rate `>= 99%`; zero unresolved `500`s on stock transactions; `100%` of resolved production incidents carry a `lessons/` post-mortem and regression test.
