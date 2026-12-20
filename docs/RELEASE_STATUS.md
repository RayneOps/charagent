# CharAgent release journal

Branch feature/charagent-v1 from 4f4aeb5, also origin/main. No deployment or external activation.
Baseline in apps/api with TEST_DATABASE_URL set to a new SQLite file, python -m pytest -q --tb=line passed 41. In apps/web npm.cmd run typecheck completed. gitleaks git --redact --no-banner found no leaks.

## Local implementation
First implementation commit 06d652e. Follow-up changes include structured-source aliases, verified test-mode periods, usage and grace checks, payment history and the first-sent-event metric. No push, merge, production activation, real send, provider charge or external deployment. Existing .env untouched. The legacy TypeScript compiler cache was removed from the Git index only.

Migrations 0003–0008 add opaque session records, sales snapshots and events, encrypted callback storage, channel mappings, checkout attempts, one-use links, knowledge publication, transport state and usage reservations. Existing accounts, historical subscriptions and documents remain. Old tokens require login. Existing documents require review and publication. Legacy follow-up rows are excluded from the deal scheduler. The new Compose name creates independent volumes. Back up a populated database before upgrade.

## Checks and fixes
Run from the root unless otherwise indicated. The local browser commands used temporary loopback ports 3311 and 8311, E2E_BASE_URL and APP_URL set to http://localhost:3311, API_INTERNAL_URL and E2E_API_URL set to http://127.0.0.1:8311, plus a new SQLite database with Base.metadata.create_all for each browser run.

| Command | Evidence |
|---|---|
| python apps/api/setup_env.py --check | Passed, no secrets printed |
| ruff check --select E9,F63,F7,F82 apps/api | Passed |
| docker compose --env-file .env.example config -q | Passed |
| docker compose --env-file .env.example -f compose.production.yaml config -q | Passed |
| docker compose --env-file .env.example -f compose.production.yaml build api web | Both images built locally. The web image predates the final billing display change. Rebuild before staging. |
| npm.cmd run typecheck and npm.cmd run build in apps/web | Passed, 24 generated pages |
| node node_modules/@playwright/test/cli.js test --reporter=list --timeout=60000 in apps/web | Seven Chromium tests passed. Four sample widths, signup and approval, tenant isolation, and a persisted quote-to-deposit workflow. Synthetic screenshots in ignored test-results. |
| python check_upgrade.py in apps/api | 64 passed on PostgreSQL 16. Fresh schema and 0002 fixture upgraded to 0008. Isolated native pg_dump and pg_restore recovered seeded knowledge. |
| docker run --rm --network none --mount type=bind,source=$PWD/.env.example,target=/app/.env.example,readonly -e TEST_DATABASE_URL=sqlite:////tmp/charagent.db -e DATABASE_URL=sqlite:////tmp/app.db charagent-production-api python -m pytest -q -p no:cacheprovider --tb=line | 64 passed on SQLite with pinned Python dependencies and no network |
| git diff --cached --check, gitleaks git --staged --redact and gitleaks git --redact | Passed for both staged sets. Repeat before publication. |

The old browser test expected obsolete copy. Updated selectors preserve signup and approval assertions. A negative AI test caught an escaped number pattern. A subsequent provider fixture showed a numeric UUID could be redacted. Model requests now reference request-local source aliases. The initial pinned image test tried to find the repository root in an isolated app directory. The test now discovers a mounted read-only sanitized example. See Makefile test-sqlite.

## Decision
GO for isolated synthetic demonstration only. NO-GO for real customers and paid launch. Provider HTTP contracts use fixtures. No provider sandbox sign-off. The PostgreSQL restore smoke test is separate from the encrypted off-site recovery gate. See ACCEPTANCE.md and PILOT.md.

Outstanding product work includes full structured setup and training review, one connected live inbox/deal experience, complete contact and consent state, working-hour scheduling, automatic FAQ policy, customer templates, reliable reconciliation after out-of-order receipts, Meta Embedded Signup, verified renewal mapping and owner notifications, production entitlement checks, monitoring, privacy deletion and retention, and encrypted restore validation. No real tenant activation before those gates. Review and test operator-controlled integrations in isolated staging after approvals. No pressure or capacity claims.
