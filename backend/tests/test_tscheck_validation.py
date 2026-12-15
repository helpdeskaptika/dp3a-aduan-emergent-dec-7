"""SEC-003: evidence_links/validation hardening on POST /api/complaints."""


def _base_payload(**overrides):
    payload = {
        "is_anonymous": True,
        "category": "KDRT",
        "kecamatan": "Woja",
        "incident_date": "2026-01-10",
        "chronology": "TEST_ Kronologi pengaduan uji validasi yang cukup panjang untuk lolos.",
        "victim_category": "Perempuan Dewasa",
    }
    payload.update(overrides)
    return payload


def _cleanup(ticket_numbers):
    if not ticket_numbers:
        return
    import os

    import pymongo

    mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
    db_name = os.environ.get("DB_NAME", "app")
    c = pymongo.MongoClient(mongo_url)
    db = c[db_name]
    db.complaints.delete_many({"ticket_number": {"$in": ticket_numbers}, "chronology": {"$regex": "^TEST_"}})
    c.close()


def test_evidence_link_javascript_scheme_rejected(client):
    resp = client.post("/complaints", json=_base_payload(evidence_links=["javascript:alert(1)"]))
    assert resp.status_code == 422, resp.text


def test_evidence_links_over_five_rejected(client):
    links = [f"https://example.com/evidence-{i}" for i in range(6)]
    resp = client.post("/complaints", json=_base_payload(evidence_links=links))
    assert resp.status_code == 422, resp.text


def test_reporter_name_over_120_chars_rejected(client):
    resp = client.post(
        "/complaints",
        json=_base_payload(is_anonymous=False, reporter_name="A" * 121),
    )
    assert resp.status_code == 422, resp.text


def test_incident_date_bad_format_rejected(client):
    resp = client.post("/complaints", json=_base_payload(incident_date="10-01-2026"))
    assert resp.status_code == 422, resp.text


def test_valid_https_evidence_link_accepted(client):
    created = []
    try:
        resp = client.post(
            "/complaints",
            json=_base_payload(evidence_links=["https://example.com/bukti-foto.jpg"]),
        )
        assert resp.status_code == 201, resp.text
        created.append(resp.json()["ticket_number"])
    finally:
        _cleanup(created)
