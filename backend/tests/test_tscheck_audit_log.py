"""Log aktivitas: an officer action (news create+delete here) is recorded in
GET /audit with the actor's email & role; only superadmin may read it."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from clerk_helpers import mint_jwt  # noqa: E402


def test_news_action_appears_in_audit_log_with_actor(client):
    headers = {"Authorization": f"Bearer {mint_jwt('superadmin')}"}

    create_resp = client.post(
        "/news",
        headers=headers,
        json={
            "title_id": "TEST_ Berita untuk uji log aktivitas",
            "summary_id": "Ringkasan uji coba log aktivitas otomatis.",
            "content_id": "Konten uji coba yang cukup panjang untuk melewati validasi minimal dua puluh karakter.",
            "category": "Edukasi",
        },
    )
    assert create_resp.status_code == 201, create_resp.text
    news_id = create_resp.json()["id"]

    try:
        audit_resp = client.get("/audit", headers=headers, params={"limit": 50})
        assert audit_resp.status_code == 200, audit_resp.text
        entries = audit_resp.json()
        match = next((e for e in entries if e["action"] == "news.create" and e["target_id"] == news_id), None)
        assert match is not None, entries[:5]
        assert match["email"] == "tscheck_superadmin+clerk_test@dompukab.go.id"
        assert match["role"] == "superadmin"
    finally:
        client.delete(f"/news/{news_id}", headers=headers)

    # Delete action is logged too.
    audit_resp2 = client.get("/audit", headers=headers, params={"limit": 50})
    delete_match = next((e for e in audit_resp2.json() if e["action"] == "news.delete" and e["target_id"] == news_id), None)
    assert delete_match is not None


def test_admin_cannot_read_audit_log(client):
    headers = {"Authorization": f"Bearer {mint_jwt('admin')}"}
    resp = client.get("/audit", headers=headers)
    assert resp.status_code == 403, resp.text
