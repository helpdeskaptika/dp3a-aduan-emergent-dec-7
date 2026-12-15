"""Peran & akses dashboard: admin is 403 on superadmin-only routes; petugas is 403
on complaint data. Positive case (superadmin allowed) is exercised by the other
dashboard-feature test files."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from clerk_helpers import mint_jwt  # noqa: E402


def test_admin_forbidden_on_superadmin_only_routes(client):
    token = mint_jwt("admin")
    headers = {"Authorization": f"Bearer {token}"}

    # PUT /content requires content:manage (superadmin only)
    content_resp = client.get("/content")
    body = content_resp.json()
    put_resp = client.put("/content", headers=headers, json=body)
    assert put_resp.status_code == 403, put_resp.text

    # POST /news requires news:manage (superadmin only)
    news_resp = client.post(
        "/news",
        headers=headers,
        json={
            "title_id": "TEST_ Berita ditolak admin",
            "summary_id": "Ringkasan uji coba yang cukup panjang untuk validasi.",
            "content_id": "Konten uji coba yang cukup panjang untuk melewati validasi minimal dua puluh karakter.",
            "category": "Edukasi",
        },
    )
    assert news_resp.status_code == 403, news_resp.text

    # GET /audit requires audit:read (superadmin only)
    audit_resp = client.get("/audit", headers=headers)
    assert audit_resp.status_code == 403, audit_resp.text


def test_petugas_forbidden_on_complaints(client):
    token = mint_jwt("petugas")
    headers = {"Authorization": f"Bearer {token}"}
    resp = client.get("/complaints", headers=headers)
    assert resp.status_code == 403, resp.text


def test_me_reflects_role_and_permissions(client):
    for role, expected_perms in (
        ("superadmin", {"content:manage", "news:manage", "stats:manage", "users:manage", "audit:read"}),
        ("admin", {"complaints:read", "reports:export"}),
        ("petugas", set()),
    ):
        token = mint_jwt(role)
        resp = client.get("/me", headers={"Authorization": f"Bearer {token}"})
        assert resp.status_code == 200, resp.text
        body = resp.json()
        assert body["role"] == role
        assert expected_perms <= set(body["permissions"])
        if role == "admin":
            assert "users:manage" not in body["permissions"]
        if role == "petugas":
            assert body["permissions"] == []
