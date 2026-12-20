def test_archive(client, make_tenant):
    a, x = make_tenant()
    path = "/api/knowledge/" + x
    data = {"title": "Hours", "content": "Open Monday"}
    doc = client.post(path, headers=a, json=data).json()["id"]
    request = {
        "channel": "WHATSAPP",
        "customer_identifier": "sample",
        "content": "Hours?",
    }
    draft = client.post("/api/inbox/" + x + "/messages", headers=a, json=request).json()
    data.update(version=1, published=False)
    assert client.put(path + "/" + doc, headers=a, json=data).status_code == 200
    assert client.put(path + "/" + doc, headers=a, json=data).status_code == 409
    assert (
        client.post(
            "/api/inbox/" + x + "/messages/" + draft["message_id"] + "/approve",
            headers=a,
        ).status_code
        == 409
    )
    preview = client.post(
        "/api/ai/" + x + "/test-response", headers=a, json={"question": "Hours?"}
    )
    assert "Monday" not in preview.json()["reply"]
    assert client.delete(path + "/" + doc + "?version=2", headers=a).status_code == 200
