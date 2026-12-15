"""SEC-001: rate limits on tracking (20/IP/10min) and submission (10/IP/hour),
plus left-most X-Forwarded-For spoofing must not bypass the limit.

These tests clear tracking_logs/submission_logs before AND after, per the
rate-limit isolation contract in SPEC.md, so they don't 429 unrelated suites.
"""

import os

import pymongo
import pytest

from .conftest import api_url

MONGO_URL = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
DB_NAME = os.environ.get("DB_NAME", "app")


@pytest.fixture
def clear_rate_logs():
    c = pymongo.MongoClient(MONGO_URL)
    db = c[DB_NAME]
    db.tracking_logs.delete_many({})
    db.submission_logs.delete_many({})
    yield db
    db.tracking_logs.delete_many({})
    db.submission_logs.delete_many({})
    c.close()


def test_tracking_rate_limit_429_after_20(client, clear_rate_logs):
    last_status = None
    for _ in range(20):
        last_status = client.get("/complaints/track/DPU-2026-00000").status_code
    assert last_status == 404  # misses, but under the limit

    resp = client.get("/complaints/track/DPU-2026-00000")
    assert resp.status_code == 429, resp.text
    assert "Terlalu banyak" in resp.json()["detail"]


PUBLIC_URL = os.environ.get(
    "PUBLIC_APP_URL", "https://dp3a-dompu--98o21e2k.preview.emergentagent.com"
)


def test_tracking_spoofed_left_most_xff_does_not_bypass_limit(clear_rate_logs):
    """Through the real ingress (Cloudflare + LB), the server must key on the
    right-most trustworthy hop. A caller-controlled left-most X-Forwarded-For
    value must not let an attacker evade the per-IP counter by rotating it."""
    import httpx

    with httpx.Client(base_url=PUBLIC_URL, timeout=30.0) as pub:
        last_status = None
        for i in range(20):
            last_status = pub.get(
                "/api/complaints/track/DPU-2026-00000",
                headers={"X-Forwarded-For": f"10.0.0.{i}"},
            ).status_code
        assert last_status == 404

        resp = pub.get(
            "/api/complaints/track/DPU-2026-00000",
            headers={"X-Forwarded-For": "10.0.0.250"},
        )
    assert resp.status_code == 429, resp.text


def test_submission_rate_limit_429_after_10(client, clear_rate_logs):
    created = []
    try:
        payload = {
            "is_anonymous": True,
            "category": "Lainnya",
            "kecamatan": "Dompu",
            "incident_date": "2026-01-10",
            "chronology": "TEST_ Kronologi uji batas pengajuan pengaduan beruntun.",
            "victim_category": "Lainnya",
        }
        last_status = None
        for _ in range(10):
            resp = client.post("/complaints", json=payload)
            last_status = resp.status_code
            if resp.status_code == 201:
                created.append(resp.json()["ticket_number"])
        assert last_status == 201

        resp = client.post("/complaints", json=payload)
        assert resp.status_code == 429, resp.text
        assert "Terlalu banyak pengaduan" in resp.json()["detail"]
    finally:
        if created:
            c = pymongo.MongoClient(MONGO_URL)
            db = c[DB_NAME]
            db.complaints.delete_many({"ticket_number": {"$in": created}, "chronology": {"$regex": "^TEST_"}})
            c.close()
