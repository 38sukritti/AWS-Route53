from fastapi.testclient import TestClient

from tests.conftest import login_as


def test_health_and_openapi_docs(client: TestClient):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "healthy"
    assert health.json()["database"] == "connected"

    docs = client.get("/docs")
    assert docs.status_code == 200


def test_login_success_and_me(client: TestClient):
    res = client.post(
        "/api/auth/login",
        json={"identifier": "alice@example.com", "password": "AlicePass!2026"},
    )
    assert res.status_code == 200
    data = res.json()
    assert data["user"]["email"] == "alice@example.com"
    assert data["user"]["username"] == "alice-admin"
    assert "route53_session" in res.cookies

    me_res = client.get("/api/auth/me")
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "alice@example.com"


def test_login_with_username(client: TestClient):
    res = client.post(
        "/api/auth/login",
        json={"identifier": "alice-admin", "password": "AlicePass!2026"},
    )
    assert res.status_code == 200
    assert res.json()["user"]["email"] == "alice@example.com"


def test_login_invalid_credentials(client: TestClient):
    res = client.post(
        "/api/auth/login",
        json={"identifier": "alice@example.com", "password": "WrongPassword"},
    )
    assert res.status_code == 401
    assert "invalid" in res.json()["detail"].lower()


def test_protected_routes_require_auth(client: TestClient):
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/hosted-zones").status_code == 401
    assert client.get("/api/dashboard/stats").status_code == 401


def test_logout_revokes_session(client: TestClient):
    token = login_as(client, "alice@example.com", "AlicePass!2026")
    headers = {"Authorization": f"Bearer {token}"}

    assert client.get("/api/auth/me", headers=headers).status_code == 200

    logout_res = client.post("/api/auth/logout", headers=headers)
    assert logout_res.status_code == 200

    # Both cookie and bearer token using the revoked jti must now fail
    assert client.get("/api/auth/me").status_code == 401
    assert client.get("/api/auth/me", headers=headers).status_code == 401


def test_register_new_user_and_duplicate_conflict(client: TestClient):
    res = client.post(
        "/api/auth/register",
        json={
            "username": "sukritti_singla",
            "email": "sukritti5106@gmail.com",
            "password": "StrongPassword!2026",
            "remember_me": True,
        },
    )
    assert res.status_code == 201, res.text
    data = res.json()
    assert data["user"]["email"] == "sukritti5106@gmail.com"
    assert data["user"]["username"] == "sukritti_singla"
    assert len(data["user"]["aws_account_id"]) == 12
    assert "route53_session" in res.cookies

    # Newly registered user is immediately authenticated with isolated 0 zones
    zones_res = client.get("/api/hosted-zones")
    assert zones_res.status_code == 200
    assert zones_res.json()["total"] == 0

    # Duplicate email or username returns 409 Conflict
    dup = client.post(
        "/api/auth/register",
        json={
            "username": "another-user",
            "email": "sukritti5106@gmail.com",
            "password": "StrongPassword!2026",
        },
    )
    assert dup.status_code == 409


def test_forgot_password_simulation(client: TestClient):
    res = client.post("/api/auth/forgot-password", json={"email": "alice@example.com"})
    assert res.status_code == 200
    assert "simulated" in res.json()["simulated_notice"].lower()


def test_user_type_root_and_iam_persists_and_enforces_login(client: TestClient):
    iam_reg = client.post(
        "/api/auth/register",
        json={
            "username": "iam_operator",
            "email": "iam.operator@example.com",
            "password": "IamPassword!2026",
            "user_type": "iam",
            "remember_me": True,
        },
    )
    assert iam_reg.status_code == 201, iam_reg.text
    assert iam_reg.json()["user"]["user_type"] == "iam"

    me_res = client.get("/api/auth/me")
    assert me_res.status_code == 200
    assert me_res.json()["user_type"] == "iam"

    # Logging in with wrong user_type is rejected
    wrong_type = client.post(
        "/api/auth/login",
        json={
            "identifier": "iam.operator@example.com",
            "password": "IamPassword!2026",
            "user_type": "root",
        },
    )
    assert wrong_type.status_code == 401
    assert "iam user" in wrong_type.json()["detail"].lower()

    # Logging in with matching user_type succeeds
    right_type = client.post(
        "/api/auth/login",
        json={
            "identifier": "iam.operator@example.com",
            "password": "IamPassword!2026",
            "user_type": "iam",
        },
    )
    assert right_type.status_code == 200
    assert right_type.json()["user"]["user_type"] == "iam"
