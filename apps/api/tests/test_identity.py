from datetime import datetime, timedelta
from config import settings
from routers import identity
from models import Link


def test_team(client, db, make_tenant, monkeypatch):
    a, x = make_tenant("owner")
    b, y = make_tenant("staff")
    email = client.get("/api/auth/me", headers=b).json()["email"]
    urls = []
    monkeypatch.setattr(
        identity, "deliver", lambda email, subject, url: urls.append(url)
    )
    path = "/api/team/" + x

    def invite():
        assert (
            client.post(
                path, headers=a, json=dict(email=email, role="VIEWER")
            ).status_code
            == 200
        )
        return dict(token=urls[-1].split("/")[-1])

    ticket = invite()
    db.query(Link).one().expires = datetime.utcnow() - timedelta(days=1)
    db.commit()
    assert client.post("/api/auth/join", headers=b, json=ticket).status_code == 400
    ticket = invite()
    assert client.post("/api/auth/join", headers=b, json=ticket).status_code == 200
    assert client.post("/api/auth/join", headers=b, json=ticket).status_code == 400
    assert (
        client.post(
            "/api/sales/" + x, headers=b, json=dict(contact="customer", enquiry="test")
        ).status_code
        == 403
    )
    rows = client.get(path, headers=a).json()
    owner = next(r for r in rows if r["role"] == "OWNER")
    staff = next(r for r in rows if r["role"] == "VIEWER")
    assert client.delete(path + "/" + owner["id"], headers=a).status_code == 403
    assert (
        client.put(
            path + "/" + staff["id"], headers=a, json=dict(role="AGENT")
        ).status_code
        == 200
    )
    assert client.post("/api/billing/" + x + "/checkout", headers=b).status_code == 403
    assert client.delete(path + "/" + staff["id"], headers=a).status_code == 200
    assert client.get("/api/sales/" + x, headers=b).status_code == 404


def test_recovery(client, monkeypatch):
    urls = []
    monkeypatch.setattr(
        identity, "deliver", lambda email, subject, url: urls.append(url)
    )
    monkeypatch.setattr(settings, "MAIL_ENABLED", True)
    data = dict(email="fixture@example.org", password="testpassword")
    assert client.post("/api/auth/register", json=data).json()["verification"]
    assert client.post("/api/auth/login", json=data).status_code == 400
    assert (
        client.post(
            "/api/auth/redeem/verify", json=dict(token=urls[-1].split("/")[-1])
        ).status_code
        == 200
    )
    token = client.post("/api/auth/login", json=data).json()["access_token"]
    client.post("/api/auth/recover", json={"email": data["email"]})
    reset = dict(token=urls[-1].split("/")[-1], password="newpassword")
    assert client.post("/api/auth/redeem/reset", json=reset).status_code == 200
    assert client.post("/api/auth/redeem/reset", json=reset).status_code == 400
    assert (
        client.get(
            "/api/auth/me", headers={"Authorization": "Bearer " + token}
        ).status_code
        == 401
    )
