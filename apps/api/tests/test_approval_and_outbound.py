import pytest

from config import Settings, settings
from services import outbound


def _send(client, headers, org, content, ident="+2348000000009"):
    return client.post(f"/api/inbox/{org}/messages", json={
        "customer_identifier": ident, "channel": "WHATSAPP", "content": content}, headers=headers)


def test_default_requires_approval_and_nothing_is_sent(client, make_tenant):
    headers, org = make_tenant()
    res = _send(client, headers, org, "Do you install panels on weekends?")
    data = res.json()
    assert res.status_code == 200
    assert data["requires_approval"] is True
    assert data["delivery_status"] == "pending_approval"
    assert data["provider"] == "mock"

    pending = client.get(f"/api/inbox/{org}/approvals", headers=headers).json()
    assert [p["id"] for p in pending] == [data["message_id"]]
    conv = client.get(f"/api/inbox/{org}/conversations", headers=headers).json()[0]
    assert conv["status"] == "AWAITING_APPROVAL"


def test_approve_dispatches_through_blocked_gateway(client, make_tenant):
    headers, org = make_tenant()
    msg_id = _send(client, headers, org, "Do you install on weekends?").json()["message_id"]
    res = client.post(f"/api/inbox/{org}/messages/{msg_id}/approve", json={"edited_content": "Yes, Saturdays."}, headers=headers)
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["is_approved"] is True
    assert body["content"] == "Yes, Saturdays."
    assert body["delivery_status"] == "blocked_outbound_disabled"
    assert body["decided_at"] is not None
    # Cannot approve twice
    assert client.post(f"/api/inbox/{org}/messages/{msg_id}/approve", headers=headers).status_code == 409
    assert client.get(f"/api/inbox/{org}/approvals", headers=headers).json() == []


def test_reject_never_dispatches(client, make_tenant, monkeypatch):
    calls = []
    monkeypatch.setattr(outbound, "dispatch", lambda m, c: calls.append(m) or "mock_sent")
    headers, org = make_tenant()
    msg_id = _send(client, headers, org, "This is terrible service").json()["message_id"]
    res = client.post(f"/api/inbox/{org}/messages/{msg_id}/reject", headers=headers)
    assert res.json()["delivery_status"] == "rejected"
    assert res.json()["is_approved"] is False
    assert calls == []
    assert client.post(f"/api/inbox/{org}/messages/{msg_id}/approve", headers=headers).status_code == 409


def test_auto_autonomy_still_holds_sensitive_classes(client, make_tenant):
    headers, org = make_tenant()
    client.put(f"/api/workspaces/{org}/profile", json={"business_name": "B", "autonomy_level": "auto"}, headers=headers)
    routine = _send(client, headers, org, "Do you have a showroom?", "+1").json()
    assert routine["requires_approval"] is False
    assert routine["delivery_status"] == "blocked_outbound_disabled"  # auto-approved, still not sent
    for text in ("How much does it cost?", "I want to speak to a human", "This is a complaint"):
        r = _send(client, headers, org, text, "+2").json()
        assert r["requires_approval"] is True, text
        assert r["delivery_status"] == "pending_approval", text


def test_mock_outbound_mode_records_mock_send(client, make_tenant, monkeypatch):
    monkeypatch.setattr(settings, "OUTBOUND_MODE", "mock")
    headers, org = make_tenant()
    msg_id = _send(client, headers, org, "Do you sell batteries?").json()["message_id"]
    res = client.post(f"/api/inbox/{org}/messages/{msg_id}/approve", headers=headers)
    assert res.json()["delivery_status"] == "mock_sent"


def test_gateway_refuses_unapproved_message():
    class M: sender_type = "ai"; is_approved = False; id = "x"
    class C: channel = "WHATSAPP"; customer_identifier = "+1"
    with pytest.raises(outbound.OutboundNotAllowed):
        outbound.dispatch(M(), C())


def test_live_outbound_mode_is_rejected_at_startup():
    errors = Settings(OUTBOUND_MODE="live").startup_errors()
    assert any("OUTBOUND_MODE" in e for e in errors)


def test_production_rejects_insecure_defaults():
    errors = Settings(APP_ENV="production", APP_SECRET_KEY="dev-secret-key-change-me",
                      DEFAULT_AI_PROVIDER="mock").startup_errors()
    assert any("APP_SECRET_KEY" in e for e in errors)
    assert any("mock" in e for e in errors)


def test_reply_quota_enforced(client, db, make_tenant):
    from models import Subscription
    headers, org = make_tenant()
    sub = db.query(Subscription).first()
    sub.monthly_reply_limit = 1
    db.commit()
    assert _send(client, headers, org, "hello").status_code == 200
    assert _send(client, headers, org, "hello again").status_code == 402
    assert client.get(f"/api/billing/{org}", headers=headers).json()["replies_used"] == 1
