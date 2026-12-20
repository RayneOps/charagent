def test_knowledge_and_ai_response(client):
    reg_res = client.post("/api/auth/register", json={
        "email": "aiowner@solar.com",
        "password": "Password123!"
    })
    token = reg_res.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    org_res = client.post("/api/workspaces", json={
        "name": "SolarTech",
        "slug": "solar-tech"
    }, headers=headers)
    org_id = org_res.json()["id"]

    # Add knowledge
    k_res = client.post(f"/api/knowledge/{org_id}", json={
        "title": "Pricing FAQ",
        "content": "Residential solar installations cost $5,000 with a 5-year warranty."
    }, headers=headers)
    assert k_res.status_code == 200

    # Test AI response
    test_res = client.post(f"/api/ai/{org_id}/test-response", json={
        "question": "How much does a residential solar system cost?"
    }, headers=headers)
    assert test_res.status_code == 200
    data = test_res.json()
    assert "PRICING_INQUIRY" in data["classification"]
    assert "Residential solar" in data["reply"]
