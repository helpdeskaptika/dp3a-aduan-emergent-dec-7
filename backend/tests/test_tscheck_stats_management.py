"""Statistik manual & otomatis: a superadmin-saved 'auto' source year mirrors
/stats/auto for that year; a 'manual' source year shows the typed numbers; and
resolved_cases > total_cases on a manual row is rejected with 422."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from clerk_helpers import mint_jwt  # noqa: E402

TEST_YEAR = 2031  # far outside the seeded 2024-2026 range; never collides with real data


def _headers():
    token = mint_jwt("superadmin")
    return {"Authorization": f"Bearer {token}"}


def test_auto_source_mirrors_computed_stats(client):
    headers = _headers()
    try:
        put_resp = client.put(f"/stats/{TEST_YEAR}", headers=headers, json={"source": "auto", "total_cases": 0, "resolved_cases": 0})
        assert put_resp.status_code == 200, put_resp.text

        auto_resp = client.get("/stats/auto", headers=headers, params={"year": TEST_YEAR})
        assert auto_resp.status_code == 200, auto_resp.text
        auto_body = auto_resp.json()

        stats_resp = client.get("/stats")
        assert stats_resp.status_code == 200, stats_resp.text
        row = next(s for s in stats_resp.json() if s["year"] == TEST_YEAR)
        assert row["source"] == "auto"
        assert row["total_cases"] == auto_body["total_cases"]
        assert row["resolved_cases"] == auto_body["resolved_cases"]
    finally:
        del_resp = client.delete(f"/stats/{TEST_YEAR}", headers=headers)
        assert del_resp.status_code == 204, del_resp.text


def test_manual_source_shows_typed_numbers_and_rejects_invalid(client):
    headers = _headers()
    try:
        put_resp = client.put(
            f"/stats/{TEST_YEAR}",
            headers=headers,
            json={"source": "manual", "total_cases": 50, "resolved_cases": 30, "by_category": {"TEST_Kategori": 50}},
        )
        assert put_resp.status_code == 200, put_resp.text
        assert put_resp.json()["total_cases"] == 50
        assert put_resp.json()["resolved_cases"] == 30

        stats_resp = client.get("/stats")
        row = next(s for s in stats_resp.json() if s["year"] == TEST_YEAR)
        assert row["source"] == "manual"
        assert row["total_cases"] == 50
        assert row["resolved_cases"] == 30

        bad_resp = client.put(
            f"/stats/{TEST_YEAR}",
            headers=headers,
            json={"source": "manual", "total_cases": 10, "resolved_cases": 20},
        )
        assert bad_resp.status_code == 422, bad_resp.text
    finally:
        del_resp = client.delete(f"/stats/{TEST_YEAR}", headers=headers)
        assert del_resp.status_code == 204, del_resp.text


def test_admin_forbidden_to_manage_stats(client):
    token = mint_jwt("admin")
    resp = client.put(
        f"/stats/{TEST_YEAR}",
        headers={"Authorization": f"Bearer {token}"},
        json={"source": "manual", "total_cases": 1, "resolved_cases": 0},
    )
    assert resp.status_code == 403, resp.text
