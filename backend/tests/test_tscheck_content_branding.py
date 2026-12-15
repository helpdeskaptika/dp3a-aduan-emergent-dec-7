"""Branding (logo, nama instansi, subjudul) di Konten Halaman: superadmin edits branding,
sees it reflected on public GET /content, restores via POST /content/reset.
Also covers access control (admin forbidden) and validation (unsafe logo_url -> 422)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from clerk_helpers import mint_jwt  # noqa: E402


def test_get_content_always_has_branding_default():
    import httpx

    with httpx.Client(base_url="http://localhost:8001/api", timeout=30.0) as c:
        body = c.get("/content").json()
        assert "branding" in body
        # Default name when nobody has customized it (or it is whatever superadmin set previously).
        assert isinstance(body["branding"]["name"], str) and body["branding"]["name"]


def test_admin_forbidden_to_edit_branding(client):
    token = mint_jwt("admin")
    body = client.get("/content").json()
    resp = client.put("/content", headers={"Authorization": f"Bearer {token}"}, json=body)
    assert resp.status_code == 403, resp.text


def test_branding_logo_url_rejects_unsafe_scheme(client):
    token = mint_jwt("superadmin")
    headers = {"Authorization": f"Bearer {token}"}
    original = client.get("/content").json()

    bad = {**original, "branding": {**original["branding"], "logo_url": "javascript:alert(1)"}}
    resp = client.put("/content", headers=headers, json=bad)
    assert resp.status_code == 422, resp.text


def test_superadmin_edits_branding_then_resets(client):
    token = mint_jwt("superadmin")
    headers = {"Authorization": f"Bearer {token}"}

    original = client.get("/content").json()

    edited = {
        **original,
        "branding": {
            "logo_url": "/api/files/tscheck-fake-logo-id",
            "name": "TEST_ Dinas Uji Coba",
            "tagline": {"id": "TEST_ Subjudul uji coba", "en": "TEST_ Test subtitle"},
        },
    }

    try:
        put_resp = client.put("/content", headers=headers, json=edited)
        assert put_resp.status_code == 200, put_resp.text
        saved = put_resp.json()
        assert saved["branding"]["name"] == "TEST_ Dinas Uji Coba"
        assert saved["branding"]["logo_url"] == "/api/files/tscheck-fake-logo-id"
        assert saved["branding"]["tagline"]["id"] == "TEST_ Subjudul uji coba"
        assert saved["branding"]["tagline"]["en"] == "TEST_ Test subtitle"

        public = client.get("/content").json()
        assert public["branding"]["name"] == "TEST_ Dinas Uji Coba"
        assert public["branding"]["logo_url"] == "/api/files/tscheck-fake-logo-id"
    finally:
        reset_resp = client.post("/content/reset", headers=headers)
        assert reset_resp.status_code == 200, reset_resp.text

    restored = client.get("/content").json()
    assert restored["branding"]["name"] == "DP3A KABUPATEN DOMPU"
    assert restored["branding"]["logo_url"] == ""
