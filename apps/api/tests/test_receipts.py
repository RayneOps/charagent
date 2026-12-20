import base64, hmac, json, os
from datetime import datetime, timedelta, timezone
import httpx
import pytest
from config import settings
from models import Receipt
from routers import providers as p


@pytest.mark.parametrize(
    "source,header,algo,prefix",
    [
        ("whatsapp", "X-Hub-Signature-256", "sha256", "sha256="),
        ("paystack", "x-paystack-signature", "sha512", ""),
    ],
)
def test_ingress(monkeypatch, client, db, source, header, algo, prefix):
    key = base64.b64encode(os.urandom(32)).decode()
    for name, value in dict(
        CHANNEL_ENCRYPTION_KEY=key,
        META_APP_SECRET="fixture",
        PAYSTACK_SECRET_KEY="fixture",
        META_WEBHOOK_VERIFY_TOKEN="fixture",
        WHATSAPP_ENABLED=True,
        BILLING_ENABLED=True,
    ).items():
        monkeypatch.setattr(settings, name, value)
    raw = b'{"entry":[{"id":"sample"}]}'
    url = "/api/webhooks/" + source
    if source == "whatsapp":
        assert (
            client.get(
                url + "?hub.mode=subscribe&hub.verify_token=fixture&hub.challenge=123"
            ).text
            == "123"
        )
    sig = prefix + hmac.new(b"fixture", raw, algo).hexdigest()
    assert (
        client.post(url, content=raw + b" ", headers={header: sig}).status_code == 403
    )
    for _ in range(2):
        assert client.post(url, content=raw, headers={header: sig}).status_code == 200
    receipt = db.query(Receipt).one()
    assert "sample" not in receipt.payload and receipt.status == "pending"
    assert p.unseal(receipt.payload, receipt.key) == raw


def test_window():
    now = datetime.now(timezone.utc)
    for seconds in (86399, 86400, 86401):
        assert p.free_form_allowed(
            now - timedelta(seconds=seconds), now, True, False
        ) == (seconds < 86400)
    assert not p.free_form_allowed(now, now, True, True)
    assert p.delivery_status(["read", "sent", "delivered"]) == "read"


def test_checkout(client, make_tenant, monkeypatch):
    a, x = make_tenant()
    b, y = make_tenant()
    monkeypatch.setattr(settings, "BILLING_ENABLED", True)
    monkeypatch.setattr(settings, "PAYSTACK_SECRET_KEY", "fixture")
    monkeypatch.setattr(settings, "PAYSTACK_PLAN_CODE_BUSINESS", "PLN_fixture")
    data = {}

    def handler(req):
        if req.method == "POST":
            data.update(json.loads(req.content))
            data.update(
                customer={"email": data["email"]},
                status="success",
                paid_at=datetime.now(timezone.utc).isoformat(),
                domain="test",
                authorization_url="https://checkout.paystack.com/fixture",
            )
        return httpx.Response(200, json={"status": True, "data": data})

    monkeypatch.setattr(p, "transport", httpx.MockTransport(handler))
    ref = client.post(f"/api/billing/{x}/checkout", headers=a).json()["reference"]
    assert client.post(f"/api/billing/{y}/verify/{ref}", headers=b).status_code == 404
    path = f"/api/billing/{x}/verify/{ref}"
    data["amount"] = 1
    assert client.post(path, headers=a).status_code == 409
    data["amount"] = 2500000
    for _ in range(2):
        assert client.post(path, headers=a).json()["status"] == "verified"
