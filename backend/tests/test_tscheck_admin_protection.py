"""Admin API protection: no token -> 401, petugas token -> 403, admin token -> 200."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from clerk_helpers import mint_jwt  # noqa: E402


def test_complaints_requires_auth_401(client):
    resp = client.get("/complaints")
    assert resp.status_code == 401, resp.text


def test_users_requires_auth_401(client):
    resp = client.get("/users")
    assert resp.status_code == 401, resp.text


def test_patch_complaint_requires_auth_401(client):
    resp = client.patch("/complaints/nonexistent-id", json={"status": "Baru"})
    assert resp.status_code == 401, resp.text


def test_petugas_role_forbidden_403(client):
    token = mint_jwt("petugas")
    headers = {"Authorization": f"Bearer {token}"}
    resp = client.get("/complaints", headers=headers)
    assert resp.status_code == 403, resp.text

    resp_users = client.get("/users", headers=headers)
    assert resp_users.status_code == 403, resp_users.text


def test_admin_role_allowed_200(client):
    """admin may triage complaints but (unlike superadmin) has no users:manage perm."""
    token = mint_jwt("admin")
    headers = {"Authorization": f"Bearer {token}"}
    resp = client.get("/complaints", headers=headers)
    assert resp.status_code == 200, resp.text
    assert isinstance(resp.json(), list)

    resp_users = client.get("/users", headers=headers)
    assert resp_users.status_code == 403, resp_users.text


def test_superadmin_role_allowed_users_200(client):
    token = mint_jwt("superadmin")
    headers = {"Authorization": f"Bearer {token}"}
    resp_users = client.get("/users", headers=headers)
    assert resp_users.status_code == 200, resp_users.text
    assert isinstance(resp_users.json()["users"], list)
