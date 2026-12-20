import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from config import settings
from database import engine
from routers import ai_router, auth_router, billing_router, followup_router, inbox_router, knowledge_router, workspace_router
from services.ai_provider import AIProviderError, get_ai_service, provider_status

logging.basicConfig(level=logging.INFO)

# Schema is managed by Alembic (`alembic upgrade head`), not create_all.
_errors = settings.startup_errors()
if _errors:
    raise RuntimeError("Invalid configuration:\n  - " + "\n  - ".join(_errors))

app = FastAPI(title="RayneOps AI Business Communications API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=False,  # bearer tokens, no cookies
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(AIProviderError)
async def ai_provider_error_handler(request: Request, exc: AIProviderError):
    return JSONResponse(status_code=exc.status_code,
                        content={"detail": exc.message, "provider": exc.provider, "error": type(exc).__name__})


for r in (auth_router, workspace_router, knowledge_router, ai_router, inbox_router, followup_router, billing_router):
    app.include_router(r.router)


@app.get("/health")
def health_check():
    """Liveness. Also reports (non-secret) AI and outbound modes so mock vs live is never ambiguous."""
    return {"status": "healthy", "service": "rayneops-chat-api", "env": settings.APP_ENV,
            "ai": provider_status(), "outbound_mode": settings.OUTBOUND_MODE}


@app.get("/health/ready")
def readiness():
    checks = {}
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        checks["database"] = "ok"
    except Exception as e:  # noqa: BLE001
        checks["database"] = f"error: {type(e).__name__}"
    try:
        import redis
        redis.Redis.from_url(settings.REDIS_URL, socket_connect_timeout=2).ping()
        checks["redis"] = "ok"
    except Exception as e:  # noqa: BLE001
        checks["redis"] = f"error: {type(e).__name__}"
    ok = all(v == "ok" for v in checks.values())
    return JSONResponse(status_code=200 if ok else 503, content={"status": "ready" if ok else "not_ready", "checks": checks})


@app.get("/health/ai")
async def ai_health(verify: bool = False):
    """AI provider status. With ?verify=true and provider=nvidia, makes ONE read-only GET /models
    call to confirm the configured model ID is served. Never sends a prompt."""
    status = provider_status()
    if verify and status["provider"] == "nvidia":
        service = get_ai_service()  # raises explicit 503 if misconfigured
        status["verification"] = await service.verify_model()
    return status
