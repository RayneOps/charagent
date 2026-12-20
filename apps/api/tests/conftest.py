import os
import uuid

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from config import settings
from database import Base, get_db
from main import app
from services.nvidia_service import NVIDIAService

# Run against Postgres by setting TEST_DATABASE_URL (see Makefile `test`); defaults to SQLite.
TEST_DATABASE_URL = os.getenv("TEST_DATABASE_URL", "sqlite:///./test.db")
_connect_args = (
    {"check_same_thread": False} if TEST_DATABASE_URL.startswith("sqlite") else {}
)
engine = create_engine(TEST_DATABASE_URL, connect_args=_connect_args)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(autouse=True)
def safe_settings(monkeypatch):
    """Every test starts in mock AI + outbound-disabled mode with no real credentials."""
    monkeypatch.setattr(settings, "MAIL_ENABLED", False)
    monkeypatch.setattr(settings, "APP_ENV", "test")
    monkeypatch.setattr(settings, "DEFAULT_AI_PROVIDER", "mock")
    monkeypatch.setattr(settings, "OUTBOUND_MODE", "disabled")
    monkeypatch.setattr(settings, "NVIDIA_API_KEY", "")
    monkeypatch.setattr(settings, "NVIDIA_MODEL", "")
    monkeypatch.setattr(NVIDIAService, "transport", None)
    yield


@pytest.fixture(scope="function")
def db():
    Base.metadata.create_all(bind=engine)
    session = TestingSessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture(scope="function")
def client(db):
    def override_get_db():
        yield db

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture
def make_tenant(client):
    """Register a user and create a workspace; returns (headers, org_id)."""

    def _make(prefix: str = "t"):
        tag = f"{prefix}-{uuid.uuid4().hex[:8]}"
        res = client.post(
            "/api/auth/register",
            json={"email": f"{tag}@example.com", "password": "Password123!"},
        )
        assert res.status_code == 200, res.text
        headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
        org = client.post(
            "/api/workspaces", json={"name": f"Org {tag}", "slug": tag}, headers=headers
        )
        assert org.status_code == 200, org.text
        return headers, org.json()["id"]

    return _make
