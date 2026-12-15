"""Kelola konten halaman: superadmin edits hero title, one mission, one service, and the
contact address, saves, sees it reflected on GET /content (public read), then restores
defaults via POST /content/reset."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from clerk_helpers import mint_jwt  # noqa: E402


def test_admin_forbidden_to_edit_content(client):
    token = mint_jwt("admin")
    body = client.get("/content").json()
    resp = client.put("/content", headers={"Authorization": f"Bearer {token}"}, json=body)
    assert resp.status_code == 403, resp.text


def test_superadmin_edits_content_then_resets(client):
    token = mint_jwt("superadmin")
    headers = {"Authorization": f"Bearer {token}"}

    original = client.get("/content").json()
    assert original["hero"]["title"]["id"]

    edited = {
        "hero": {
            "title": {"id": "TEST_ Judul Beranda Uji Coba", "en": original["hero"]["title"]["en"]},
            "subtitle": original["hero"]["subtitle"],
        },
        "about": {
            "vision": original["about"]["vision"],
            "missions": [
                {"id": "TEST_ Misi uji coba otomatis.", "en": "TEST_ Automated test mission."},
                *original["about"]["missions"][1:],
            ],
            "structure": original["about"]["structure"],
            "legal": original["about"]["legal"],
        },
        "services": [
            {
                "icon": original["services"][0]["icon"],
                "title": {"id": "TEST_ Layanan Uji Coba", "en": original["services"][0]["title"]["en"]},
                "desc": original["services"][0]["desc"],
            },
            *original["services"][1:],
        ],
        "contact": {
            **original["contact"],
            "address": {"id": "TEST_ Alamat kontak uji coba otomatis", "en": original["contact"]["address"]["en"]},
        },
    }

    try:
        put_resp = client.put("/content", headers=headers, json=edited)
        assert put_resp.status_code == 200, put_resp.text
        saved = put_resp.json()
        assert saved["hero"]["title"]["id"] == "TEST_ Judul Beranda Uji Coba"
        assert saved["about"]["missions"][0]["id"] == "TEST_ Misi uji coba otomatis."
        assert saved["services"][0]["title"]["id"] == "TEST_ Layanan Uji Coba"
        assert saved["contact"]["address"]["id"] == "TEST_ Alamat kontak uji coba otomatis"

        # Public read reflects the edit.
        public = client.get("/content").json()
        assert public["hero"]["title"]["id"] == "TEST_ Judul Beranda Uji Coba"
        assert public["contact"]["address"]["id"] == "TEST_ Alamat kontak uji coba otomatis"
    finally:
        reset_resp = client.post("/content/reset", headers=headers)
        assert reset_resp.status_code == 200, reset_resp.text

    restored = client.get("/content").json()
    assert restored["hero"]["title"]["id"] == original["hero"]["title"]["id"]
    assert restored["contact"]["address"]["id"] == original["contact"]["address"]["id"]
