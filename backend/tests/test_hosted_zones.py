from fastapi.testclient import TestClient

from tests.conftest import login_as


def test_hosted_zone_crud_and_persistence(client: TestClient):
    token = login_as(client, "alice@example.com", "AlicePass!2026")
    headers = {"Authorization": f"Bearer {token}"}

    # Create Public Zone
    create_res = client.post(
        "/api/hosted-zones",
        headers=headers,
        json={
            "domain_name": "ExampleCorp.com.",
            "description": "Production DNS zone",
            "zone_type": "PUBLIC",
        },
    )
    assert create_res.status_code == 201, create_res.text
    zone = create_res.json()
    assert zone["domain_name"] == "examplecorp.com"
    assert zone["zone_id"].startswith("Z0")
    assert zone["zone_type"] == "PUBLIC"
    assert zone["record_count"] == 2  # Default simulated NS + SOA records

    # Duplicate domain rejected
    dup_res = client.post(
        "/api/hosted-zones",
        headers=headers,
        json={"domain_name": "examplecorp.com", "zone_type": "PUBLIC"},
    )
    assert dup_res.status_code == 409

    # Create Private Zone
    priv_res = client.post(
        "/api/hosted-zones",
        headers=headers,
        json={
            "domain_name": "corp.internal",
            "description": "Internal VPC DNS",
            "zone_type": "PRIVATE",
            "vpc_id": "vpc-1234abcd",
            "vpc_region": "us-west-2",
        },
    )
    assert priv_res.status_code == 201
    assert priv_res.json()["vpc_id"] == "vpc-1234abcd"

    # List with search & filter
    list_res = client.get("/api/hosted-zones?search=examplecorp&zone_type=PUBLIC", headers=headers)
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1
    assert list_res.json()["items"][0]["zone_id"] == zone["zone_id"]

    # Update zone metadata
    upd_res = client.put(
        f"/api/hosted-zones/{zone['zone_id']}",
        headers=headers,
        json={"description": "Updated prod description"},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["description"] == "Updated prod description"

    # Dashboard stats reflect created zones
    stats_res = client.get("/api/dashboard/stats", headers=headers)
    assert stats_res.status_code == 200
    assert stats_res.json()["total_hosted_zones"] == 2
    assert stats_res.json()["public_hosted_zones"] == 1
    assert stats_res.json()["private_hosted_zones"] == 1

    # Delete zone
    del_res = client.delete(f"/api/hosted-zones/{zone['zone_id']}", headers=headers)
    assert del_res.status_code == 204
    assert client.get(f"/api/hosted-zones/{zone['zone_id']}", headers=headers).status_code == 404


def test_hosted_zone_validation_and_cross_user_isolation(client: TestClient):
    alice_token = login_as(client, "alice@example.com", "AlicePass!2026")
    alice_headers = {"Authorization": f"Bearer {alice_token}"}

    # Invalid domain name
    bad_res = client.post(
        "/api/hosted-zones",
        headers=alice_headers,
        json={"domain_name": "not_a_domain", "zone_type": "PUBLIC"},
    )
    assert bad_res.status_code == 422

    created = client.post(
        "/api/hosted-zones",
        headers=alice_headers,
        json={"domain_name": "alice-private.io", "zone_type": "PUBLIC"},
    ).json()
    zone_id = created["zone_id"]

    # Log in as Bob and attempt IDOR access on Alice's zone
    bob_token = login_as(client, "bob@example.com", "BobPass!2026")
    bob_headers = {"Authorization": f"Bearer {bob_token}"}

    assert client.get(f"/api/hosted-zones/{zone_id}", headers=bob_headers).status_code == 403
    assert (
        client.put(
            f"/api/hosted-zones/{zone_id}",
            headers=bob_headers,
            json={"description": "Hijacked"},
        ).status_code
        == 403
    )
    assert client.delete(f"/api/hosted-zones/{zone_id}", headers=bob_headers).status_code == 403

    # Bob's listing must not include Alice's zone
    bob_list = client.get("/api/hosted-zones", headers=bob_headers).json()
    assert bob_list["total"] == 0


def test_bulk_delete_hosted_zones_and_ownership(client: TestClient):
    alice_token = login_as(client, "alice@example.com", "AlicePass!2026")
    alice_headers = {"Authorization": f"Bearer {alice_token}"}

    z1 = client.post(
        "/api/hosted-zones",
        headers=alice_headers,
        json={"domain_name": "bulk1.example.com", "zone_type": "PUBLIC"},
    ).json()["zone_id"]
    z2 = client.post(
        "/api/hosted-zones",
        headers=alice_headers,
        json={"domain_name": "bulk2.example.com", "zone_type": "PUBLIC"},
    ).json()["zone_id"]

    # Bob cannot bulk delete Alice's zones
    bob_token = login_as(client, "bob@example.com", "BobPass!2026")
    bob_headers = {"Authorization": f"Bearer {bob_token}"}
    assert (
        client.post(
            "/api/hosted-zones/bulk-delete",
            headers=bob_headers,
            json={"zone_ids": [z1]},
        ).status_code
        == 403
    )

    # Alice can bulk delete her own zones
    bulk_res = client.post(
        "/api/hosted-zones/bulk-delete",
        headers=alice_headers,
        json={"zone_ids": [z1, z2]},
    )
    assert bulk_res.status_code == 200
    assert bulk_res.json()["affected_count"] == 2
    assert client.get("/api/hosted-zones", headers=alice_headers).json()["total"] == 0
