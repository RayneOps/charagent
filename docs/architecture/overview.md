# RayneOps AI Business Communications SaaS - Architecture Overview

## System Components
1. **Frontend (`apps/web`)**: Next.js 16, TypeScript, Tailwind CSS, shadcn/ui primitives.
2. **Backend API (`apps/api`)**: FastAPI, Pydantic v2, SQLAlchemy 2, Alembic migrations.
3. **Database & Cache**: PostgreSQL 15 (with pgvector support) and Redis 7.
4. **Workers (`workers/communications`)**: Celery background workers for asynchronous tasks, email polling, follow-ups, and webhook processing.
5. **AI Routing Layer**: Multi-provider LLM abstraction (Grok, NVIDIA, OpenRouter, Mock).
6. **Integrations**: Official Meta WhatsApp Cloud API, Gmail OAuth, Microsoft Graph, Brevo, Paystack.

## Implementation status (audited 2026-11-24)
- Frontend: Next.js 16.4 / React 19 / Tailwind 3. No shadcn/ui components are present.
- Backend: FastAPI + SQLAlchemy 2. Schema managed by Alembic (`apps/api/migrations`, head `0002`).
- Database: PostgreSQL 15 (plain image; pgvector is **not** installed or used). Knowledge retrieval concatenates all workspace documents; there is no embedding search.
- Workers: a Celery worker connects to Redis but **has no tasks**. Follow-ups are stored but never executed. There is no `workers/communications` directory.
- AI: `mock` and `nvidia` only (`apps/api/services/ai_provider.py`). Grok and OpenRouter are disabled placeholders with no adapter code.
- Integrations: **none implemented.** WhatsApp, Gmail, Microsoft Graph, Brevo and Paystack have no code. Inbound messages come from the in-app simulator. Outbound goes through `services/outbound.py`, which only blocks or mock-logs.
