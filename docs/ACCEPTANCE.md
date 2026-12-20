# Release evidence and staging gates

See RELEASE_STATUS.md for command outcomes. Fixtures and HTTP mocks cannot establish provider approval. No provider sandbox has been exercised.

## Local verification
Use a clean checkout and keep any pre-existing .env. Set up Python 3.11 in a virtual environment and Node 22. Run these from the root, using separate shells for servers and tests.

```sh
python -m pip install -r apps/api/requirements.txt
# Only for a fresh checkout with no .env
python apps/api/setup_env.py --init
python apps/api/setup_env.py --check
docker compose config -q
docker compose --env-file .env.example -f compose.production.yaml config -q
docker compose up -d db redis
docker compose run --rm api alembic upgrade head
docker compose up --build -d
docker compose ps
python -m pip install ruff
ruff check --select E9,F63,F7,F82 apps/api
make test-sqlite
cd apps/api
python check_upgrade.py
cd ../web
npm ci
npm run typecheck
npm run build
npx playwright install chromium
npm run test:e2e
```

Run browser workflows only against a fresh synthetic development stack with MAIL_ENABLED=false, AI_ENABLED=false and OUTBOUND_ENABLED=false. Screenshots are under ignored test-results. Use a disposable SQLite TEST_DATABASE_URL and python -m pytest -q for standalone unit tests. The test fixture drops tables in its test database. Never point it at app data. check_upgrade.py runs its own disposable postgres:16-alpine container. Production image targets PostgreSQL 15, which needs separate qualification.
Run git diff --check, gitleaks git --redact and gitleaks git --staged --redact before a push.

## Opt-in staging only
Use a separate domain, database, keys, mail recipients and test project. Record operator, explicit consent, timestamps, provider references, configuration revision and sanitized outcomes. Do not use real customers. Ineligible steps must remain blocked.

1. NVIDIA. Record contractual entitlement, model license and permitted data processing first. In an isolated non-production API enable AI_ENABLED, supply NVIDIA_API_KEY and NVIDIA_MODEL and request /health/ai?verify=true. Require model_listed. Use admin test-response with a synthetic published FAQ and inspect model, evidence, refusal and timeout. Never send real chats. Production inference is locked.
2. Meta. Verify Tech Provider onboarding, business verification, app review, whatsapp_business_management and whatsapp_business_messaging permissions, phone registration, subscription, number eligibility, billing and applicable template approvals. Confirm current requirements in [Meta developer documentation](https://developers.facebook.com/docs/whatsapp/embedded-signup/). Register the HTTPS /api/webhooks/whatsapp callback. In an isolated development process only, set META_TEST_ORG_ID to an explicitly authorized fixture workspace and use owner POST /api/whatsapp/{org_id}/bootstrap. This subscribes a test account, so separate permission is required. Check signed inbound and duplicate timestamps. A send drill requires a reviewed staging-only worker override and verified entitlement. Keep it blocked in this build. When authorized later, a consenting tester initiates a text, the agent approves one response within the service window and the tester checks a receipt. Reconcile unknown status without retrying. Revoke test permissions when finished.
3. Paystack. Use test mode and a test Business plan. Owner POST /api/billing/{org_id}/checkout, complete only an approved test checkout, then POST /api/billing/{org_id}/verify/{reference}. Confirm the redirect alone changes nothing. Replay signed charge.success, invoice.payment_failed and subscription.disable JSON using HMAC-SHA512 over the exact raw bytes with the test key and header x-paystack-signature. Confirm duplicate handling. Test receipts require an independently verified transaction or matching stored reference, period and workspace. Unmapped events stay in quarantine. Confirm actual sandbox event fields before release. See [Paystack webhook guidance](https://paystack.com/docs/payments/webhooks/) and [subscription events](https://paystack.com/docs/payments/subscriptions/).
4. Mail. In development enable MAIL_ENABLED with Mailpit, inspect localhost:8025 and verify one-time links. For a separately approved Brevo drill, use a verified sender and an allowlisted operator, check provider receipt, link expiry, reuse rejection and reset revocation. No campaigns.
5. Restore. Follow deployment/production.md. A native pg_restore smoke test is separate from the encrypted off-site recovery gate.

## Release blockers
No production registration, checkout, sending or inference sign-off. Missing independent Embedded Signup, reconnect and template/consent lifecycle, event reconciliation and safe dead-letter replay, complete renewal/grace enforcement and period resets, independent model evidence evaluation and usage metering, complete retention, deletion and restore tombstones. Test template rejection, two simultaneous workers, stale knowledge races, partitioned tenant loads, callback replay and paid-period transitions before launch. Complete production image, TLS, alerting, accessibility, privacy, capacity and encrypted recovery drills before admitting real data.
