"""User B must not be able to read or modify anything in user A's workspace."""

import uuid


def _seed(client, headers, org_id):
    client.post(
        f"/api/knowledge/{org_id}",
        json={"title": "Secret", "content": "A-only pricing"},
        headers=headers,
    )
    r = client.post(
        f"/api/inbox/{org_id}/messages",
        json={
            "customer_identifier": "+2348000000001",
            "channel": "WHATSAPP",
            "content": "How much is it?",
        },
        headers=headers,
    )
    assert r.status_code == 200, r.text
    return r.json()


def test_cross_tenant_access_is_denied_everywhere(client, make_tenant):
    a_headers, a_org = make_tenant("a")
    b_headers, b_org = make_tenant("b")
    seeded = _seed(client, a_headers, a_org)
    conv_id, msg_id = seeded["conversation_id"], seeded["message_id"]

    attempts = [
        ("get", f"/api/knowledge/{a_org}", None),
        ("post", f"/api/knowledge/{a_org}", {"title": "x", "content": "y"}),
        ("get", f"/api/workspaces/{a_org}/profile", None),
        (
            "put",
            f"/api/workspaces/{a_org}/profile",
            {"business_name": "Hijacked", "autonomy_level": "auto"},
        ),
        ("get", f"/api/inbox/{a_org}/conversations", None),
        ("get", f"/api/inbox/{a_org}/conversations/{conv_id}/messages", None),
        ("get", f"/api/inbox/{a_org}/approvals", None),
        (
            "post",
            f"/api/inbox/{a_org}/messages",
            {"customer_identifier": "x", "channel": "EMAIL", "content": "hi"},
        ),
        ("post", f"/api/inbox/{a_org}/messages/{msg_id}/approve", None),
        ("post", f"/api/inbox/{a_org}/messages/{msg_id}/reject", None),
        ("post", f"/api/ai/{a_org}/test-response", {"question": "price?"}),
        ("post", f"/api/ai/{a_org}/train", {"message": "hi"}),
        ("get", f"/api/followups/{a_org}", None),
        (
            "post",
            f"/api/followups/{a_org}",
            {
                "customer_identifier": "x",
                "channel": "EMAIL",
                "purpose": "p",
                "scheduled_for": "2030-01-01T00:00:00",
            },
        ),
        ("get", f"/api/billing/{a_org}", None),
        ("post", f"/api/billing/{a_org}/upgrade", {"plan_name": "scale"}),
    ]
    for method, url, body in attempts:
        res = (
            getattr(client, method)(url, json=body, headers=b_headers)
            if body is not None
            else getattr(client, method)(url, headers=b_headers)
        )
        assert res.status_code == 404, (
            f"{method.upper()} {url} -> {res.status_code} {res.text}"
        )

    # B also cannot reach A's objects through B's own workspace id.
    assert (
        client.get(
            f"/api/inbox/{b_org}/conversations/{conv_id}/messages", headers=b_headers
        ).status_code
        == 404
    )
    assert (
        client.post(
            f"/api/inbox/{b_org}/messages/{msg_id}/approve", headers=b_headers
        ).status_code
        == 404
    )

    # A's data is untouched.
    assert (
        client.get(f"/api/billing/{a_org}", headers=a_headers).json()["plan_name"]
        == "business"
    )
    assert len(client.get(f"/api/knowledge/{a_org}", headers=a_headers).json()) == 1
    assert (
        client.get(f"/api/inbox/{a_org}/approvals", headers=a_headers).json()[0]["id"]
        == msg_id
    )
    # B sees only its own workspace.
    assert [
        o["id"] for o in client.get("/api/workspaces", headers=b_headers).json()
    ] == [b_org]


def test_unauthenticated_and_malformed_ids(client, make_tenant):
    headers, org = make_tenant()
    assert client.get(f"/api/knowledge/{org}").status_code == 401
    assert client.get("/api/knowledge/not-a-uuid", headers=headers).status_code == 422
    assert (
        client.get(f"/api/knowledge/{uuid.uuid4()}", headers=headers).status_code == 404
    )


def test_viewer_role_cannot_write(client, db, make_tenant):
    from models import OrganizationMember, User, UserRole

    owner_headers, org = make_tenant("owner")
    viewer_headers, _ = make_tenant("viewer")
    viewer = db.query(User).filter(User.email.like("viewer-%")).first()
    db.add(
        OrganizationMember(
            user_id=viewer.id, organization_id=uuid.UUID(org), role=UserRole.VIEWER
        )
    )
    db.commit()
    seeded = _seed(client, owner_headers, org)

    assert (
        client.get(f"/api/inbox/{org}/approvals", headers=viewer_headers).status_code
        == 200
    )
    assert (
        client.post(
            f"/api/inbox/{org}/messages/{seeded['message_id']}/approve",
            headers=viewer_headers,
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/knowledge/{org}",
            json={"title": "t", "content": "c"},
            headers=viewer_headers,
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/billing/{org}/upgrade",
            json={"plan_name": "scale"},
            headers=viewer_headers,
        ).status_code
        == 403
    )
