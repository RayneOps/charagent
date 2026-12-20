# Environment Setup — RayneOps Chat

Audited 2026-11-24 against the source (`apps/api/config.py`, `apps/web/lib/api.ts`), `compose.yaml`, `.env.example` and `docs/`.

Every variable in this file was checked against the code. If a variable is marked **not read by any code**, setting it changes nothing.

## Quick start (no credentials needed)

```bash
cp .env.example .env        # defaults: mock AI, outbound disabled
docker compose up -d        # see "Docker Compose v5 note" below if the build step errors
# web  http://localhost:3001   api  http://localhost:8001   health http://localhost:8001/health
```

## 1. Core runtime

| Variable | Purpose | Mandatory | Where to get it | Mock / default OK locally? |
|---|---|---|---|---|
| `APP_ENV` | `development`, `test` or `production`. `production` refuses to start with an insecure secret, mock AI or a `*` CORS origin. It also disables the free plan switch. | No (default `development`) | Your choice | Yes |
| `DATABASE_URL` | SQLAlchemy URL for PostgreSQL. Compose builds it for you. | Yes, but compose provides it | Local: compose `db` service (`rayneops_chat_db`). Prod: managed Postgres. | Must be a real Postgres. Tests can use SQLite or `TEST_DATABASE_URL`. |
| `CHAT_DB_PASSWORD` | Password for the compose Postgres. Compose uses it in `DATABASE_URL`. | No (default `postgres`) | Your choice | Yes |
| `REDIS_URL` | Celery broker/backend and the readiness check. Compose sets it. | Yes, but compose provides it | Local: compose `redis`. Prod: managed Redis. | Must be a real Redis |
| `APP_SECRET_KEY` | HS256 JWT signing key | Yes (prod: ≥32 random chars) | `python -c "import secrets;print(secrets.token_urlsafe(48))"` | Dev default is fine locally only |
| `ACCESS_TOKEN_HOURS` | JWT lifetime | No (24) | — | Yes |
| `ENCRYPTION_KEY` | Reserved for encrypting stored channel credentials. **Not read by any code yet.** | No | `python -c "import base64,os;print(base64.b64encode(os.urandom(32)).decode())"` | Yes (unused) |
| `PUBLIC_APP_URL` | Public web URL. Reserved for email links and OAuth callbacks, which are not implemented yet. | No | Your domain | Yes |
| `CORS_ORIGINS` | Comma-separated browser origins allowed to call the API | Yes in prod | Your web origin(s) | Default `http://localhost:3001` |
| `NEXT_PUBLIC_API_URL` | API base URL used **by the browser**. It is inlined at build time. | Yes | Local: `http://localhost:8001` | Yes |

## 2. AI provider

| Variable | Purpose | Mandatory | Where to get it | Mock replaces it? |
|---|---|---|---|---|
| `DEFAULT_AI_PROVIDER` | `mock` or `nvidia`. `grok`/`openrouter` are recognised but **disabled** (503). Unknown values stop startup. | No (default `mock`) | — | — |
| `NVIDIA_API_KEY` | Bearer token for NVIDIA NIM | Only when `DEFAULT_AI_PROVIDER=nvidia` | build.nvidia.com: sign in, then create an API key | **Yes.** Mock mode never contacts NVIDIA. Placeholders (`nv-mock-key`, anything with "mock") are rejected in nvidia mode. |
| `NVIDIA_MODEL` | Chat model ID sent as `model` | Only in nvidia mode. **No default.** | Choose from `GET https://integrate.api.nvidia.com/v1/models`, then confirm with `GET /health/ai?verify=true` | Yes |
| `NVIDIA_BASE_URL` | OpenAI-compatible base URL. The adapter calls `{base}/chat/completions` and `{base}/models`. | No (`https://integrate.api.nvidia.com/v1`) | NVIDIA docs, or a self-hosted NIM URL | Yes |
| `NVIDIA_TIMEOUT` | Request timeout (s) | No (60) | — | Yes |
| `NVIDIA_MAX_TOKENS` | Max tokens per reply | No (512) | — | Yes |
| `NVIDIA_TEMPERATURE` | Reply temperature (classification always uses 0) | No (0.3) | — | Yes |
| `XAI_API_KEY` | Grok slot, kept for a future adapter. **Not read by any adapter.** | No | console.x.ai | N/A (disabled) |
| `OPENROUTER_API_KEY` | OpenRouter slot, kept for a future adapter. **Not read by any adapter.** | No | openrouter.ai | N/A (disabled) |

**Model ID warning.** The previous configuration defaulted to `meta/llama-3.1-70b-instruct`. On 2026-11-24 that ID was **not** in NVIDIA's public `/v1/models` list (32 models listed). The default was removed on purpose; pick a current ID yourself. Chat-capable IDs seen in that list include `nvidia/nemotron-3.5-lightning-30b-a3b`, `nvidia/nemotron-3-ultra-550b-a55b`, `mistralai/mistral-large-4-1t-a52b`, `google/gemma-4-31b-it` and `moonshotai/kimi-k3.1-pro`. Their chat-completions behaviour has **not** been verified with a real key.

**No silent fallback.** In nvidia mode, a missing or placeholder key or a missing model returns **503**. An upstream error (401, 404, 429, 5xx, timeout, malformed or empty response) returns **502** with the provider name. The customer message is kept, no AI reply is stored, and the conversation moves to `HUMAN_HANDLING`. Every stored AI reply records `ai_provider` and `ai_model`. `/health` shows `ai.provider`, `ai.live` and `ai.configured`.

## 3. Outbound delivery

| Variable | Purpose | Mandatory | Mock? |
|---|---|---|---|
| `OUTBOUND_MODE` | `disabled` (default): approved replies get `delivery_status=blocked_outbound_disabled`. `mock`: they are logged as `mock_sent`. **No other value is accepted, and there is no live sender in the code.** | No | It is the mock |

## 4. Test-only

| Variable | Purpose |
|---|---|
| `TEST_DATABASE_URL` | Pytest database. `make test` points it at `rayneops_chat_test` (never the dev DB). Default: SQLite file. |
| `E2E_BASE_URL` / `E2E_API_URL` | Playwright targets (default `http://localhost:3001` / `http://localhost:8001`) |

## 5. Planned integrations: NOT IMPLEMENTED

No code reads these variables, and **no mock exists either**. The earlier version of this document said they were "mocked in development". That was inaccurate: the features are simply absent. Obtain them only when the integration is built.

| Variable(s) | Planned use | Where to get it |
|---|---|---|
| `META_APP_ID`, `META_APP_SECRET`, `META_VERIFY_TOKEN`, `META_ACCESS_TOKEN`, `META_PHONE_NUMBER_ID`, `META_WABA_ID` | WhatsApp Cloud API inbound webhook and sending | developers.facebook.com: create an app, add the WhatsApp product, then open WhatsApp Manager. A system-user permanent token is needed for production. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Gmail OAuth sync | console.cloud.google.com: OAuth client, Gmail API, consent screen (restricted-scope verification) |
| `MICROSOFT_CLIENT_ID`, `MICROSOFT_CLIENT_SECRET`, `MICROSOFT_TENANT_ID` | Outlook / Microsoft 365 via Graph | portal.azure.com: Entra ID app registration |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | Transactional email (verification, password reset) | app.brevo.com: SMTP & API keys, plus a verified sender/domain |
| `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY` | Plan checkout and webhooks | dashboard.paystack.com: Settings, API Keys & Webhooks (test keys first) |

## 6. Ports and isolation (vs. RayneOps Social in `../media`)

| | Chat (this app) | Social dev compose | Social prod compose |
|---|---|---|---|
| Compose project | `rayneops-chat` | `media` (directory name) | `media` |
| Web | 3001 | — | 3200 |
| API | 8001 | — | 4200 |
| Postgres (host) | 127.0.0.1:**5434** | 5433 | not published |
| Redis (host) | 127.0.0.1:**6381** | 6380 | not published |
| Database name | `rayneops_chat_db` (+ `rayneops_chat_test`) | `rayneops_social` | `rayneops_social_prod` |
| Volumes | `rayneops-chat_postgres_data`, `rayneops-chat_redis_data` | `media_pgdata_social`, `media_redisdata_social` | `media_pgdata_social_prod`, … |

Chat previously bound 5433 and 6380, the **same host ports as Social's dev compose**, so the two stacks could not run together. That is fixed. Each app has its own Redis container and volume, so queues and caches cannot mix.

## 7. Docker Compose v5 note

On this machine `docker compose build` goes through Buildx bake and stops with `additional privileges requested: pass --allow=fs.read=...`. Workaround used during verification:

```bash
docker build -t rayneops-chat-api apps/api && docker tag rayneops-chat-api rayneops-chat-worker
docker build -t rayneops-chat-web -f apps/web/Dockerfile.dev apps/web
docker compose up -d --no-build
```
