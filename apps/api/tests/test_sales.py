from datetime import datetime, timedelta, timezone
from config import settings


def test_sample(client):
    def at(i):
        return client.get(f"/api/sample/{i}").json()

    assert at(0)["tentative"] != at(1)["day"]
    assert at(1)["stage"] == "Ready to quote"
    assert at(3)["stage"] != "Quoted"
    assert at(5)["reminder"] and not at(6)["reminder"] and at(6)["waiting"]
    assert at(8)["booked"] == 30000000 and at(8)["collected"] == 10000000


def test_sale(client, make_tenant):
    a, x = make_tenant()
    b, y = make_tenant()
    url = "/api/sales/" + x

    def new():
        return client.post(
            url, headers=a, json=dict(contact="=cmd", enquiry="Catering")
        ).json()

    row = new()
    assert new()["id"] != row["id"]
    path = url + "/" + row["id"]
    assert client.get(url, headers=b).status_code == 404
    assert client.get(url + "/export.csv", headers=b).status_code == 404
    assert (
        client.post(
            "/api/sales/" + y + "/" + row["id"],
            headers=b,
            json=dict(action="win", version=1),
        ).status_code
        == 404
    )

    def act(action, code=200, **fields):
        result = client.post(
            path, headers=a, json=dict(action=action, version=row["version"], **fields)
        )
        assert result.status_code == code, result.text
        if code == 200:
            row.update(result.json())

    now = datetime.now(timezone.utc)
    day = str(now.date() + timedelta(days=7))
    act(
        "details",
        service="Catering",
        package="Classic",
        location="Gwarinpa",
        guests=150,
        day=day,
    )
    act("revise", lines=[dict(description="Food", quantity=150, kobo=200000)], day=day)
    act("approve", 409, revision=2)
    act("external", 409, revision=1, reference="external")
    act("approve", revision=1)
    act("external", revision=1, reference="external")
    act("remind", due=(now + timedelta(days=1)).isoformat())
    act("reply", text="ok")
    assert row["reminder"] is None
    act("win", text="Confirmed")
    act("payment", amount=10000000, day=str(now.date()), reference="deposit")
    csv = client.get(url + "/export.csv", headers=a).text
    assert "'=cmd" in csv and "30000000" in csv and "10000000" in csv
    act("reverse", reference="deposit", text="Duplicate record")
    assert row["collected"] == 0 and row["booked"] == 30000000
    act("reverse", 409, reference="deposit", text="Repeated")


def test_cookie(client, monkeypatch):
    monkeypatch.setattr(settings, "APP_ENV", "development")
    headers = {"Origin": settings.PUBLIC_APP_URL, "X-CharAgent": "1"}
    data = dict(email="cookie@example.com", password="Password123!")
    assert client.post("/api/auth/register", json=data).status_code == 403
    response = client.post("/api/auth/register", json=data, headers=headers)
    assert (
        "HttpOnly" in response.headers["set-cookie"]
        and "access_token" not in response.json()
    )
    cookie = client.cookies.get("ca_session")
    assert client.get("/api/auth/me").status_code == 200
    assert client.post("/api/auth/logout", headers=headers).status_code == 200
    assert (
        client.get(
            "/api/auth/me", headers={"Cookie": "ca_session=" + cookie}
        ).status_code
        == 401
    )


def test_reminder_replay(client, make_tenant, db):
    from worker import tick

    headers, org = make_tenant()
    path = "/api/sales/" + org
    sale = client.post(
        path, json={"contact": "fixture", "enquiry": "party"}, headers=headers
    ).json()
    now = datetime.now(timezone.utc)
    result = client.post(
        path + "/" + sale["id"],
        headers=headers,
        json=dict(
            action="remind", version=1, due=(now + timedelta(minutes=1)).isoformat()
        ),
    )
    assert result.status_code == 200
    tick(db, now)
    assert client.get(path, headers=headers).json()[0]["version"] == 2
    for _ in range(2):
        tick(db, now + timedelta(minutes=2))
    assert client.get(path, headers=headers).json()[0]["version"] == 3
