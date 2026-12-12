from fastapi.testclient import TestClient

from tests.conftest import login_as


def _create_zone(client: TestClient, headers: dict, domain: str = "testzone.dev") -> str:
    res = client.post(
        "/api/hosted-zones",
        headers=headers,
        json={"domain_name": domain, "zone_type": "PUBLIC"},
    )
    assert res.status_code == 201
    return res.json()["zone_id"]


def test_all_nine_dns_record_types_crud(client: TestClient):
    token = login_as(client, "alice@example.com", "AlicePass!2026")
    headers = {"Authorization": f"Bearer {token}"}
    zone_id = _create_zone(client, headers)

    sample_records = [
        {"record_name": "", "record_type": "A", "ttl": 300, "record_values": [{"value": "192.0.2.10"}]},
        {"record_name": "", "record_type": "AAAA", "ttl": 300, "record_values": [{"value": "2001:db8::1"}]},
        {"record_name": "www", "record_type": "CNAME", "ttl": 300, "record_values": [{"value": "testzone.dev"}]},
        {"record_name": "", "record_type": "TXT", "ttl": 300, "record_values": [{"value": "v=spf1 ~all"}]},
        {
            "record_name": "",
            "record_type": "MX",
            "ttl": 3600,
            "record_values": [{"priority": 10, "host": "mail.testzone.dev"}],
        },
        {
            "record_name": "sub",
            "record_type": "NS",
            "ttl": 172800,
            "record_values": [{"value": "ns1.testzone.dev"}, {"value": "ns2.testzone.dev"}],
        },
        {
            "record_name": "10.2.0.192",
            "record_type": "PTR",
            "ttl": 300,
            "record_values": [{"value": "host.testzone.dev"}],
        },
        {
            "record_name": "_sip._tcp",
            "record_type": "SRV",
            "ttl": 600,
            "record_values": [{"priority": 10, "weight": 5, "port": 5060, "target": "sip.testzone.dev"}],
        },
        {
            "record_name": "",
            "record_type": "CAA",
            "ttl": 3600,
            "record_values": [{"flags": 0, "tag": "issue", "value": "letsencrypt.org"}],
        },
    ]

    created_ids = []
    for rec in sample_records:
        res = client.post(f"/api/hosted-zones/{zone_id}/records", headers=headers, json=rec)
        assert res.status_code == 201, f"Failed {rec['record_type']}: {res.text}"
        created_ids.append(res.json()["record_id"])

    # List & verify default NS+SOA (2) + 9 user records = 11 total
    all_res = client.get(f"/api/hosted-zones/{zone_id}/records?page=1&page_size=5", headers=headers)
    assert all_res.status_code == 200
    assert all_res.json()["total"] == 11
    assert len(all_res.json()["items"]) == 5
    assert all_res.json()["total_pages"] == 3

    # Verify default NS & SOA records exist and are system-protected
    soa_res = client.get(f"/api/hosted-zones/{zone_id}/records?record_type=SOA", headers=headers)
    assert soa_res.status_code == 200
    assert soa_res.json()["total"] == 1
    soa_rec = soa_res.json()["items"][0]
    assert soa_rec["is_system"] is True
    assert soa_rec["is_protected"] is True

    # Protected record cannot be deleted until protection is turned off
    assert client.delete(f"/api/hosted-zones/{zone_id}/records/{soa_rec['record_id']}", headers=headers).status_code == 409
    unprot = client.patch(
        f"/api/hosted-zones/{zone_id}/records/{soa_rec['record_id']}/protection",
        headers=headers,
        json={"is_protected": False},
    )
    assert unprot.status_code == 200 and unprot.json()["is_protected"] is False

    # Alias + Differentiator + Health check + Routing policy filter test
    alias_res = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        headers=headers,
        json={
            "record_name": "cdn",
            "record_type": "A",
            "ttl": 300,
            "routing_policy": "Weighted",
            "differentiator": "primary-eu",
            "is_alias": True,
            "alias_target": "d111111abcdef8.cloudfront.net",
            "health_check_id": "hc-0123456789abcdef0",
            "evaluate_target_health": True,
            "is_protected": True,
            "record_values": [],
        },
    )
    assert alias_res.status_code == 201, alias_res.text
    alias_data = alias_res.json()
    assert alias_data["is_alias"] is True
    assert alias_data["differentiator"] == "primary-eu"
    assert alias_data["health_check_id"] == "hc-0123456789abcdef0"
    assert alias_data["evaluate_target_health"] is True
    assert alias_data["is_protected"] is True

    weighted_filter = client.get(
        f"/api/hosted-zones/{zone_id}/records?routing_policy=Weighted",
        headers=headers,
    )
    assert weighted_filter.status_code == 200
    assert weighted_filter.json()["total"] == 1
    assert weighted_filter.json()["items"][0]["record_id"] == alias_data["record_id"]

    mx_res = client.get(f"/api/hosted-zones/{zone_id}/records?record_type=MX", headers=headers)
    assert mx_res.status_code == 200
    assert mx_res.json()["total"] == 1
    assert mx_res.json()["items"][0]["display_values"] == ["10 mail.testzone.dev"]

    # Update A record
    a_id = created_ids[0]
    upd = client.put(
        f"/api/hosted-zones/{zone_id}/records/{a_id}",
        headers=headers,
        json={"ttl": 60, "record_values": [{"value": "198.51.100.77"}]},
    )
    assert upd.status_code == 200
    assert upd.json()["ttl"] == 60
    assert upd.json()["display_values"] == ["198.51.100.77"]

    # Export BIND & JSON
    bind_res = client.get(f"/api/hosted-zones/{zone_id}/export?format=bind", headers=headers)
    assert bind_res.status_code == 200
    assert "$ORIGIN testzone.dev." in bind_res.text

    # Delete record
    del_res = client.delete(f"/api/hosted-zones/{zone_id}/records/{a_id}", headers=headers)
    assert del_res.status_code == 204

    # Deleting hosted zone cascades remaining records
    assert client.delete(f"/api/hosted-zones/{zone_id}", headers=headers).status_code == 204


def test_dns_record_validation_and_cross_user_isolation(client: TestClient):
    alice_token = login_as(client, "alice@example.com", "AlicePass!2026")
    alice_headers = {"Authorization": f"Bearer {alice_token}"}
    zone_id = _create_zone(client, alice_headers, "securezone.io")

    # Invalid IPv4
    bad_a = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        headers=alice_headers,
        json={"record_name": "app", "record_type": "A", "ttl": 300, "record_values": [{"value": "999.999.1.1"}]},
    )
    assert bad_a.status_code == 422

    # Invalid CNAME at apex
    bad_apex_cname = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        headers=alice_headers,
        json={"record_name": "@", "record_type": "CNAME", "ttl": 300, "record_values": [{"value": "other.com"}]},
    )
    assert bad_apex_cname.status_code == 400

    # Invalid CAA tag
    bad_caa = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        headers=alice_headers,
        json={
            "record_name": "",
            "record_type": "CAA",
            "ttl": 300,
            "record_values": [{"flags": 0, "tag": "invalidtag", "value": "ca.org"}],
        },
    )
    assert bad_caa.status_code == 422

    # Valid record creation + duplicate check
    rec_res = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        headers=alice_headers,
        json={"record_name": "api", "record_type": "A", "ttl": 300, "record_values": [{"value": "203.0.113.5"}]},
    )
    assert rec_res.status_code == 201
    record_id = rec_res.json()["record_id"]

    dup_res = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        headers=alice_headers,
        json={"record_name": "api", "record_type": "A", "ttl": 300, "record_values": [{"value": "203.0.113.6"}]},
    )
    assert dup_res.status_code == 409

    # Bob cannot access or mutate Alice's DNS records
    bob_token = login_as(client, "bob@example.com", "BobPass!2026")
    bob_headers = {"Authorization": f"Bearer {bob_token}"}
    assert client.get(f"/api/hosted-zones/{zone_id}/records", headers=bob_headers).status_code == 403
    assert client.get(f"/api/hosted-zones/{zone_id}/records/{record_id}", headers=bob_headers).status_code == 403
    assert (
        client.delete(f"/api/hosted-zones/{zone_id}/records/{record_id}", headers=bob_headers).status_code
        == 403
    )


def test_bind_import_preview_commit_and_bulk_record_ops(client: TestClient):
    token = login_as(client, "alice@example.com", "AlicePass!2026")
    headers = {"Authorization": f"Bearer {token}"}
    zone_id = _create_zone(client, headers, "importzone.org")

    # Pre-existing A record to test conflict detection
    existing_res = client.post(
        f"/api/hosted-zones/{zone_id}/records",
        headers=headers,
        json={"record_name": "www", "record_type": "A", "ttl": 300, "record_values": [{"value": "192.0.2.1"}]},
    )
    assert existing_res.status_code == 201

    bind_text = """
$ORIGIN importzone.org.
$TTL 600
@   IN  SOA ns-1024.awsdns-00.org. awsdns-hostmaster.amazon.com. 2 7200 900 1209600 86400
www     300 IN  A   198.51.100.10
api     IN  A   203.0.113.20
@       IN  TXT "v=spf1 ~all"
badhost IN  A   999.999.1.1
"""

    preview = client.post(
        f"/api/hosted-zones/{zone_id}/records/import/preview",
        headers=headers,
        json={"content": bind_text},
    )
    assert preview.status_code == 200, preview.text
    pdata = preview.json()
    assert pdata["conflict_count"] == 2  # existing www A + default SOA
    assert len(pdata["valid_records"]) == 4
    assert len(pdata["errors"]) == 1

    # Commit with skip mode (preserves existing www 192.0.2.1 & default SOA)
    commit_skip = client.post(
        f"/api/hosted-zones/{zone_id}/records/import/commit",
        headers=headers,
        json={"content": bind_text, "conflict_mode": "skip"},
    )
    assert commit_skip.status_code == 200
    assert commit_skip.json()["created_count"] == 2
    assert commit_skip.json()["skipped_count"] == 2

    # Commit with overwrite mode (updates all 4 matching records including www & SOA)
    commit_over = client.post(
        f"/api/hosted-zones/{zone_id}/records/import/commit",
        headers=headers,
        json={"content": bind_text, "conflict_mode": "overwrite"},
    )
    assert commit_over.status_code == 200
    assert commit_over.json()["updated_count"] == 4

    recs = client.get(f"/api/hosted-zones/{zone_id}/records", headers=headers).json()["items"]
    www_rec = next(r for r in recs if r["record_name"] == "www.importzone.org")
    assert www_rec["display_values"] == ["198.51.100.10"]
    user_rec_ids = [r["record_id"] for r in recs if not r["is_protected"]]
    assert len(user_rec_ids) == 3

    # Bulk TTL update
    ttl_res = client.post(
        f"/api/hosted-zones/{zone_id}/records/bulk-ttl",
        headers=headers,
        json={"record_ids": user_rec_ids, "ttl": 120},
    )
    assert ttl_res.status_code == 200
    assert ttl_res.json()["affected_count"] == 3

    # Bulk delete unprotected records
    del_res = client.post(
        f"/api/hosted-zones/{zone_id}/records/bulk-delete",
        headers=headers,
        json={"record_ids": user_rec_ids},
    )
    assert del_res.status_code == 200
    assert del_res.json()["affected_count"] == 3
    # Only the 2 protected default records (NS + SOA) remain
    assert client.get(f"/api/hosted-zones/{zone_id}/records", headers=headers).json()["total"] == 2
