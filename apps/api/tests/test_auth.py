def test_register_and_login(client):
    response = client.post("/api/auth/register", json={
        "email": "owner@business.com",
        "password": "SecurePassword123!",
        "full_name": "Business Owner"
    })
    assert response.status_code == 200
    data = response.json()
    assert "access_token" in data

    login_res = client.post("/api/auth/login", json={
        "email": "owner@business.com",
        "password": "SecurePassword123!"
    })
    assert login_res.status_code == 200
    assert "access_token" in login_res.json()
