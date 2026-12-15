"""Ticket tracking: seeded ticket shows status/history, unknown ticket 404, no reporter identity leaked."""

SEEDED_TICKET = "DPU-2026-08819"  # seeded KDRT complaint, identified reporter 'Siti M.'


def test_track_known_ticket_shows_status_and_history(client):
    resp = client.get(f"/complaints/track/{SEEDED_TICKET}")
    assert resp.status_code == 200, resp.text
    body = resp.json()
    assert body["ticket_number"] == SEEDED_TICKET
    assert body["status"] == "Diverifikasi"
    assert body["officer_notes"]
    assert isinstance(body["history_logs"], list) and len(body["history_logs"]) >= 1

    # Public response must never expose reporter identity or chronology, even though this ticket is identified.
    for leaky_field in ("reporter_name", "reporter_phone", "reporter_email", "chronology"):
        assert leaky_field not in body, f"{leaky_field} leaked in public track response"


def test_track_unknown_ticket_returns_404(client):
    resp = client.get("/complaints/track/DPU-2026-00000")
    assert resp.status_code == 404, resp.text
