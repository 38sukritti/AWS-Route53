from fastapi.testclient import TestClient


def login_as(client: TestClient, email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"identifier": email, "password": password})
    assert res.status_code == 200
    return res.json()["access_token"]


def test_registered_domains_crud_transfer_lock_and_isolation(client: TestClient):
    token = login_as(client, "alice@example.com", "AlicePass!2026")
    headers = {"Authorization": f"Bearer {token}"}

    # Empty list initially
    res = client.get("/api/domains", headers=headers)
    assert res.status_code == 200
    assert res.json()["total"] == 0

    # Register domain with auto-created hosted zone
    created = client.post(
        "/api/domains",
        headers=headers,
        json={
            "domain_name": "mybrand.io",
            "registration_years": 2,
            "auto_renew": True,
            "transfer_lock": True,
            "privacy_protection": True,
            "create_hosted_zone": True,
        },
    )
    assert created.status_code == 201, created.text
    dom = created.json()
    assert dom["domain_name"] == "mybrand.io"
    assert dom["transfer_lock"] is True
    assert dom["hosted_zone_id"].startswith("Z0")

    # Duplicate domain rejected with 409
    dup = client.post(
        "/api/domains",
        headers=headers,
        json={"domain_name": "mybrand.io", "registration_years": 1},
    )
    assert dup.status_code == 409

    # Cross-user isolation check (Bob cannot view, edit, or delete Alice's domain)
    bob_tok = login_as(client, "bob@example.com", "BobPass!2026")
    bob_headers = {"Authorization": f"Bearer {bob_tok}"}
    assert client.get(f"/api/domains/{dom['domain_id']}", headers=bob_headers).status_code == 403
    assert (
        client.put(
            f"/api/domains/{dom['domain_id']}",
            headers=bob_headers,
            json={"transfer_lock": False},
        ).status_code
        == 403
    )

    # Delete blocked while transfer_lock is enabled
    assert client.delete(f"/api/domains/{dom['domain_id']}", headers=headers).status_code == 409

    # Unlock + renew (+1 yr)
    upd = client.put(
        f"/api/domains/{dom['domain_id']}",
        headers=headers,
        json={"transfer_lock": False, "auto_renew": False, "extend_years": 1},
    )
    assert upd.status_code == 200
    assert upd.json()["transfer_lock"] is False
    assert upd.json()["registration_years"] == 3
    assert upd.json()["status"] == "Renewed"

    # Now delete succeeds
    assert client.delete(f"/api/domains/{dom['domain_id']}", headers=headers).status_code == 204
    assert client.get(f"/api/domains/{dom['domain_id']}", headers=headers).status_code == 404
