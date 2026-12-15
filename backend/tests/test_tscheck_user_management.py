"""Manajemen pengguna: superadmin changes another user's role (petugas->admin) and
it takes effect; demoting the last remaining superadmin is rejected with 409."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from clerk_helpers import mint_jwt, _load_users  # noqa: E402


def _headers(role):
    return {"Authorization": f"Bearer {mint_jwt(role)}"}


def test_superadmin_changes_other_users_role(client):
    """Uses the dedicated 'target' tscheck fixture user (never the petugas fixture
    used for auth in other tests) and restores it to petugas afterwards."""
    users = _load_users()
    target_id = users["target"]["id"]
    headers = _headers("superadmin")

    try:
        patch_resp = client.patch(f"/users/{target_id}/role", headers=headers, json={"role": "admin"})
        assert patch_resp.status_code == 200, patch_resp.text
        assert patch_resp.json()["role"] == "admin"

        list_resp = client.get("/users", headers=headers)
        assert list_resp.status_code == 200
        entry = next(u for u in list_resp.json()["users"] if u["user_id"] == target_id)
        assert entry["role"] == "admin"

        # New role takes effect for the account itself.
        target_headers = {"Authorization": f"Bearer {mint_jwt('target')}"}
        me_resp = client.get("/me", headers=target_headers)
        assert me_resp.status_code == 200
        assert me_resp.json()["role"] == "admin"
    finally:
        restore_resp = client.patch(f"/users/{target_id}/role", headers=headers, json={"role": "petugas"})
        assert restore_resp.status_code == 200, restore_resp.text


def test_demoting_last_superadmin_rejected_409(client):
    """Temporarily promotes the tscheck 'admin' fixture to superadmin so there are
    two, demotes it back (succeeds, not-last), then proves the guard fires when
    only one superadmin (the tscheck fixture) remains."""
    users = _load_users()
    admin_fixture_id = users["admin"]["id"]
    superadmin_fixture_id = users["superadmin"]["id"]
    headers = _headers("superadmin")

    promote_resp = client.patch(f"/users/{admin_fixture_id}/role", headers=headers, json={"role": "superadmin"})
    assert promote_resp.status_code == 200, promote_resp.text

    try:
        demote_ok = client.patch(f"/users/{admin_fixture_id}/role", headers=headers, json={"role": "admin"})
        assert demote_ok.status_code == 200, demote_ok.text

        demote_last = client.patch(f"/users/{superadmin_fixture_id}/role", headers=headers, json={"role": "admin"})
        assert demote_last.status_code == 409, demote_last.text
    finally:
        # Ensure final state: fixture admin back to admin, fixture superadmin stays superadmin.
        client.patch(f"/users/{admin_fixture_id}/role", headers=headers, json={"role": "admin"})
        list_resp = client.get("/users", headers=headers)
        entry = next(u for u in list_resp.json()["users"] if u["user_id"] == superadmin_fixture_id)
        assert entry["role"] == "superadmin"
