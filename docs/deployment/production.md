# Production Deployment Guide (Contabo Cloud VPS 4 - 4 vCPU, 8 GB RAM)

## Prerequisites
- Docker & Docker Compose installed on VPS.
- Caddy configured as reverse proxy and TLS terminator.
- Environment variables configured in `.env.production`.

## Startup Command
docker compose -f compose.yaml -f compose.production.yaml up --build -d

## Backup Procedure
Automated nightly encrypted backup of PostgreSQL database:
pg_dump -U postgres rayneops_db | gzip > /secure/backups/rayneops_db_$(date +%F).sql.gz

> **Status (2026-11-24): not production-ready. Do not deploy.** `compose.production.yaml` does not exist. The web image only has a dev Dockerfile (`next dev`). The database name is `rayneops_chat_db`, not `rayneops_db`. No backup job is configured. See the audit report for blockers.
