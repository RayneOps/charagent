def test_inbox_messaging_flow(client):
    reg_res = client.post("/api/auth/register", json={
        "email": "inboxowner@solar.com",
        "password": "Password123!"
    })
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    org_res = client.post("/api/workspaces", json={
        "name": "Inbox Solar",
        "slug": "inbox-solar"
    }, headers=headers)
    org_id = org_res.json()["id"]

    # Send incoming message simulation
    msg_res = client.post(f"/api/inbox/{org_id}/messages", json={
        "customer_identifier": "+2348012345678",
        "customer_name": "John Doe",
        "channel": "WHATSAPP",
        "content": "How much for a solar installation?"
    }, headers=headers)
    assert msg_res.status_code == 200
    data = msg_res.json()
    assert data["status"] == "success"
    assert "ai_reply" in data

    # List conversations
    conv_res = client.get(f"/api/inbox/{org_id}/conversations", headers=headers)
    assert conv_res.status_code == 200
    convs = conv_res.json()
    assert len(convs) == 1
    assert convs[0]["customer_identifier"] == "+2348012345678"
