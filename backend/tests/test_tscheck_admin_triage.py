"""Admin triage: an admin changes a complaint's status/notes and the change is visible
on the public tracking endpoint for that ticket."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from clerk_helpers import mint_jwt  # noqa: E402


def test_admin_updates_status_visible_on_public_track(client):
    """Complaints have no delete route (official records, per spec) — the fixture
    this test creates is left in place, named with TEST_ so it is never mistaken
    for real data, and its final status is set to 'Selesai' (resolved) rather than
    deleted."""
    token = mint_jwt("admin")
    headers = {"Authorization": f"Bearer {token}"}

    create_resp = client.post(
        "/complaints",
        json={
            "is_anonymous": True,
            "category": "Lainnya",
            "kecamatan": "Dompu",
            "incident_date": "2026-02-01",
            "chronology": "TEST_ Kronologi untuk uji alur triase admin yang cukup panjang.",
            "victim_category": "Lainnya",
        },
    )
    assert create_resp.status_code == 201, create_resp.text
    ticket_number = create_resp.json()["ticket_number"]

    list_resp = client.get("/complaints", headers=headers, params={"q": ticket_number})
    assert list_resp.status_code == 200, list_resp.text
    matches = [c for c in list_resp.json() if c["ticket_number"] == ticket_number]
    assert len(matches) == 1, matches
    created_id = matches[0]["id"]

    patch_resp = client.patch(
        f"/complaints/{created_id}",
        headers=headers,
        json={"status": "Dalam Proses", "officer_notes": "TEST_ catatan petugas uji otomatis"},
    )
    assert patch_resp.status_code == 200, patch_resp.text
    assert patch_resp.json()["status"] == "Dalam Proses"

    track_resp = client.get(f"/complaints/track/{ticket_number}")
    assert track_resp.status_code == 200, track_resp.text
    track_body = track_resp.json()
    assert track_body["status"] == "Dalam Proses"
    assert track_body["officer_notes"] == "TEST_ catatan petugas uji otomatis"

    # Confirm there genuinely is no delete route (spec deviation), then resolve instead.
    assert client.delete(f"/complaints/{created_id}", headers=headers).status_code == 405
    close_resp = client.patch(f"/complaints/{created_id}", headers=headers, json={"status": "Selesai"})
    assert close_resp.status_code == 200, close_resp.text


def test_admin_search_with_regex_metacharacters_does_not_error(client):
    """Admin search `q` must be re.escape'd — a catastrophic-backtracking-looking
    pattern like '(a+)+' must be treated as a literal string, not a regex, and
    return quickly with 200 (not hang or 500)."""
    token = mint_jwt("admin")
    headers = {"Authorization": f"Bearer {token}"}

    resp = client.get("/complaints", headers=headers, params={"q": "(a+)+"})
    assert resp.status_code == 200, resp.text
    assert isinstance(resp.json(), list)
