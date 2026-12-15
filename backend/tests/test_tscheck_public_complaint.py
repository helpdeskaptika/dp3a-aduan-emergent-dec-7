"""Public complaint submission: anonymous ok, identified requires a name, repeats succeed."""

import re

TICKET_RE = re.compile(r"^DPU-\d{4}-[A-Z0-9]{5}-[A-Z0-9]{5}$")
UNAMBIGUOUS_CHARS = set("0O1I")


def _base_payload(**overrides):
    payload = {
        "is_anonymous": True,
        "category": "KDRT",
        "kecamatan": "Woja",
        "incident_date": "2026-01-10",
        "chronology": "TEST_ Kronologi pengaduan uji otomatis yang cukup panjang untuk lolos validasi.",
        "victim_category": "Perempuan Dewasa",
    }
    payload.update(overrides)
    return payload


def test_anonymous_complaint_returns_ticket(client):
    created_ids = []
    try:
        resp = client.post("/complaints", json=_base_payload())
        assert resp.status_code == 201, resp.text
        body = resp.json()
        assert TICKET_RE.match(body["ticket_number"]), body
        ticket_suffix = body["ticket_number"].split("-", 2)[2]
        assert not (UNAMBIGUOUS_CHARS & set(ticket_suffix.replace("-", ""))), body
        assert "reporter_name" not in body
        assert "chronology" not in body
        assert "reporter_phone" not in body
        assert "reporter_email" not in body
        created_ids.append(body["ticket_number"])
    finally:
        _cleanup(created_ids)


def test_legacy_ticket_still_trackable(client):
    resp = client.get("/complaints/track/DPU-2026-08819")
    assert resp.status_code == 200, resp.text


def test_identified_complaint_requires_name(client):
    resp = client.post(
        "/complaints",
        json=_base_payload(is_anonymous=False, reporter_name=""),
    )
    assert resp.status_code == 422, resp.text


def test_identified_complaint_with_name_succeeds(client):
    created_ids = []
    try:
        resp = client.post(
            "/complaints",
            json=_base_payload(is_anonymous=False, reporter_name="TEST_ Pelapor Otomatis"),
        )
        assert resp.status_code == 201, resp.text
        body = resp.json()
        assert TICKET_RE.match(body["ticket_number"])
        created_ids.append(body["ticket_number"])
    finally:
        _cleanup(created_ids)


def test_repeated_submissions_all_succeed(client):
    created_ids = []
    try:
        for _ in range(3):
            resp = client.post("/complaints", json=_base_payload())
            assert resp.status_code == 201, resp.text
            created_ids.append(resp.json()["ticket_number"])
        assert len(set(created_ids)) == 3
    finally:
        _cleanup(created_ids)


def _cleanup(ticket_numbers):
    """Best-effort cleanup via direct Mongo delete, filtered to our TEST_ chronology prefix only."""
    if not ticket_numbers:
        return
    import os

    import pymongo

    mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
    db_name = os.environ.get("DB_NAME", "app")
    c = pymongo.MongoClient(mongo_url)
    db = c[db_name]
    db.complaints.delete_many(
        {
            "ticket_number": {"$in": ticket_numbers},
            "chronology": {"$regex": "^TEST_"},
        }
    )
    c.close()
