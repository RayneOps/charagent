def test_create_and_list_workspace(client):
    reg_res = client.post("/api/auth/register", json={
        "email": "admin@solar.com",
        "password": "Password123!"
    })
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    res = client.post("/api/workspaces", json={
        "name": "Lagos Solar",
        "slug": "lagos-solar"
    }, headers=headers)
    assert res.status_code == 200
    org = res.json()
    assert org["name"] == "Lagos Solar"
    assert org["slug"] == "lagos-solar"

    list_res = client.get("/api/workspaces", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1
