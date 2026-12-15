"""Laporan CSV: admin/superadmin can export complaints/summary/stats CSVs (column
selection, delimiter, BOM, optional header banner, formula-cell neutralisation);
audit.csv is superadmin-only (admin gets 403)."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from clerk_helpers import mint_jwt  # noqa: E402


def _headers(role):
    token = mint_jwt(role)
    return {"Authorization": f"Bearer {token}"}


def test_complaints_csv_columns_delimiter_bom(client):
    headers = _headers("admin")
    resp = client.get(
        "/reports/complaints.csv",
        headers=headers,
        params={"columns": "ticket_number,category,status", "sep": "semicolon", "header": "false"},
    )
    assert resp.status_code == 200, resp.text
    body = resp.content.decode("utf-8-sig")
    assert resp.content.startswith(b"\xef\xbb\xbf")
    first_line = body.splitlines()[0]
    assert first_line == "Nomor Tiket;Kategori;Status"

    # Comma delimiter + filters (status/category) still returns 200 with matching header order.
    resp2 = client.get(
        "/reports/complaints.csv",
        headers=headers,
        params={"columns": "status,ticket_number", "sep": "comma", "status": "Selesai", "category": "Kekerasan Seksual", "header": "false"},
    )
    assert resp2.status_code == 200, resp2.text
    body2 = resp2.content.decode("utf-8-sig")
    assert body2.splitlines()[0] == "Status,Nomor Tiket"


def test_complaints_csv_formula_cell_neutralised(client):
    """A complaint whose chronology starts with '=' must come back prefixed with
    a leading apostrophe in the CSV export (anti formula-injection)."""
    headers = _headers("admin")
    create_resp = client.post(
        "/complaints",
        json={
            "is_anonymous": True,
            "category": "Lainnya",
            "kecamatan": "Dompu",
            "incident_date": "2026-03-01",
            "chronology": "=cmd|'/c calc'!A1 TEST_ kronologi diawali formula untuk uji keamanan ekspor csv.",
            "victim_category": "Lainnya",
        },
    )
    assert create_resp.status_code == 201, create_resp.text
    ticket = create_resp.json()["ticket_number"]

    resp = client.get(
        "/reports/complaints.csv",
        headers=headers,
        params={"columns": "ticket_number,chronology", "sep": "comma", "header": "false"},
    )
    assert resp.status_code == 200
    body = resp.content.decode("utf-8-sig")
    rows = {line.split(",", 1)[0]: line for line in body.splitlines()[1:]}
    row = rows.get(ticket)
    assert row is not None, body
    assert "'=cmd" in row, row


def test_summary_csv_has_total_rows(client):
    headers = _headers("admin")
    resp = client.get("/reports/summary.csv", headers=headers, params={"header": "true"})
    assert resp.status_code == 200, resp.text
    body = resp.content.decode("utf-8-sig")
    assert "TOTAL" in body
    assert "REKAPITULASI PENGADUAN" in body


def test_stats_csv(client):
    headers = _headers("superadmin")
    resp = client.get("/reports/stats.csv", headers=headers)
    assert resp.status_code == 200, resp.text
    body = resp.content.decode("utf-8-sig")
    assert "Tahun" in body.splitlines()[-1] or "Sumber" in body


def test_audit_csv_superadmin_only(client):
    admin_resp = client.get("/reports/audit.csv", headers=_headers("admin"))
    assert admin_resp.status_code == 403, admin_resp.text

    superadmin_resp = client.get("/reports/audit.csv", headers=_headers("superadmin"))
    assert superadmin_resp.status_code == 200, superadmin_resp.text
    body = superadmin_resp.content.decode("utf-8-sig")
    assert "LOG AKTIVITAS" in body
