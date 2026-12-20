import base64, json, os, time, uuid
from datetime import datetime, timedelta
import httpx
import pytest
from config import settings
from models import Channel, Conversation, Message, Receipt, Subscription
from routers import transport as wa
from routers.providers import seal


@pytest.mark.parametrize(
    "outcome", ["accepted", "unknown", "takeover", "disconnect", "optout"]
)
def test_cloud(client, make_tenant, db, monkeypatch, outcome):
    a, x = make_tenant()
    org = uuid.UUID(x)
    for k, v in dict(
        WHATSAPP_ENABLED=True,
        OUTBOUND_ENABLED=True,
        META_GRAPH_VERSION="v25.0",
        CHANNEL_ENCRYPTION_KEY=base64.b64encode(os.urandom(32)).decode(),
    ).items():
        monkeypatch.setattr(settings, k, v)
    link = Channel(
        org=org, account="123", phone="456", active=True, token=seal(b"fixture", x)
    )
    db.add(link)
    sub = db.query(Subscription).one()
    sub.status = "active"
    sub.current_period_end = datetime.utcnow() + timedelta(days=1)
    db.commit()

    def event(value):
        payload = {
            "object": "whatsapp_business_account",
            "entry": [
                {
                    "id": "123",
                    "changes": [
                        {
                            "field": "messages",
                            "value": {"metadata": {"phone_number_id": "456"}, **value},
                        }
                    ],
                }
            ],
        }
        r = Receipt(key="abc", payload=seal(json.dumps(payload).encode(), "abc"))
        wa.ingest(db, r)
        db.commit()

    stamp = str(int(time.time()))
    inbound = {
        "id": "in",
        "type": "text",
        "timestamp": stamp,
        "from": "12345",
        "text": {"body": "Details?"},
    }
    event({"messages": [inbound, inbound]})
    assert db.query(Message).count() == 1
    conv = db.query(Conversation).one()
    path = f"/api/inbox/{x}/conversations/{conv.id}/action"
    action = dict(version=conv.version, action="manual", text="Please confirm the date")
    assert client.post(path, headers=a, json=action).status_code == 200
    assert client.post(path, headers=a, json=action).status_code == 409
    mid = db.query(Message).filter_by(sender_type="human").one().id
    calls = []

    def handler(req):
        calls.append(req)
        assert req.url.path == "/v25.0/456/messages"
        if outcome == "unknown":
            raise httpx.ReadTimeout("timeout")
        return httpx.Response(200, json={"messages": [{"id": "out"}]})

    monkeypatch.setattr(wa, "transport", httpx.MockTransport(handler))
    if outcome == "takeover":
        client.post(path, headers=a, json=dict(version=conv.version, action="pause"))
    if outcome == "disconnect":
        client.delete("/api/whatsapp/" + x, headers=a)
    if outcome == "optout":
        event({"messages": [dict(inbound, id="stop", text={"body": "STOP"})]})
    wa.dispatch(db, mid)
    wa.dispatch(db, mid)
    msg = db.get(Message, mid)
    if outcome in ("accepted", "unknown"):
        assert len(calls) == 1 and msg.delivery_status == outcome
    else:
        assert not calls and msg.delivery_status in ("stale", "blocked")
    if outcome == "accepted":
        event(
            {
                "statuses": [
                    dict(id="out", timestamp=stamp, status=s)
                    for s in ["read", "sent", "delivered"]
                ]
            }
        )
        assert msg.delivery_status == "read"
        timing = client.get(f"/api/inbox/{x}/response-time", headers=a).json()
        assert timing["answered"] == 1 and timing["median_seconds"] == 0
