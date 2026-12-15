"""CSV reports for the office: complaint data (choose columns, period, filters), recap
counts, yearly statistics, and the activity log. Delimiter selectable (`;` opens directly in
Indonesian-locale Excel), UTF-8 with BOM, spreadsheet formulas neutralised."""

import csv
import io
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, HTTPException, Query, Response

from lib.audit import log_action
from lib.db import db
from lib.dates import to_utc
from lib.roles import require_perm
from models.complaint import CATEGORIES, KECAMATAN, STATUSES
from routers.stats import resolve_stats

router = APIRouter()

WITA = ZoneInfo("Asia/Makassar")


def _fmt_dt(value) -> str:
    if isinstance(value, datetime):
        if value.tzinfo is None:
            value = value.replace(tzinfo=timezone.utc)
        return value.astimezone(WITA).strftime("%Y-%m-%d %H:%M")
    return str(value or "")


def _needs(c: dict) -> str:
    parts = []
    if c.get("needs_emergency_shelter"):
        parts.append("Rumah aman")
    if c.get("needs_psychological_aid"):
        parts.append("Psikologis")
    if c.get("needs_legal_aid"):
        parts.append("Hukum")
    return ", ".join(parts)


# key -> (header, getter). Order here is the default column order.
COMPLAINT_COLUMNS: dict[str, tuple[str, object]] = {
    "ticket_number": ("Nomor Tiket", lambda c: c.get("ticket_number", "")),
    "created_at": ("Tanggal Lapor (WITA)", lambda c: _fmt_dt(c.get("created_at"))),
    "incident_date": ("Tanggal Kejadian", lambda c: c.get("incident_date", "")),
    "category": ("Kategori", lambda c: c.get("category", "")),
    "victim_category": ("Korban", lambda c: c.get("victim_category", "")),
    "kecamatan": ("Kecamatan", lambda c: c.get("kecamatan", "")),
    "status": ("Status", lambda c: c.get("status", "")),
    "priority": ("Prioritas", lambda c: c.get("priority", "")),
    "is_anonymous": ("Anonim", lambda c: "Ya" if c.get("is_anonymous") else "Tidak"),
    "reporter_name": ("Nama Pelapor", lambda c: c.get("reporter_name") or ""),
    "reporter_phone": ("No. HP Pelapor", lambda c: c.get("reporter_phone") or ""),
    "reporter_email": ("Email Pelapor", lambda c: c.get("reporter_email") or ""),
    "needs": ("Kebutuhan Pendampingan", _needs),
    "chronology": ("Kronologi", lambda c: c.get("chronology", "")),
    "officer_notes": ("Tanggapan Petugas", lambda c: c.get("officer_notes", "")),
    "updated_at": ("Terakhir Diperbarui (WITA)", lambda c: _fmt_dt(c.get("updated_at"))),
}
DEFAULT_COLUMNS = ["ticket_number", "created_at", "incident_date", "category", "victim_category", "kecamatan", "status", "priority", "is_anonymous"]


def _safe(value) -> str:
    s = str(value)
    return f"'{s}" if s[:1] in ("=", "+", "-", "@", "\t", "\r") else s


def _csv_response(filename: str, header: list[str], rows: list[list], delimiter: str, title: list[str] | None = None) -> Response:
    buf = io.StringIO()
    writer = csv.writer(buf, delimiter=delimiter, quoting=csv.QUOTE_MINIMAL, lineterminator="\r\n")
    for line in title or []:
        writer.writerow([_safe(line)])
    if title:
        writer.writerow([])
    writer.writerow(header)
    for row in rows:
        writer.writerow([_safe(v) for v in row])
    return Response(
        content="\ufeff" + buf.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


def _period(start: str | None, end: str | None) -> dict:
    """YYYY-MM-DD bounds interpreted as WITA calendar days, inclusive."""
    rng: dict = {}
    try:
        if start:
            rng["$gte"] = datetime.strptime(start, "%Y-%m-%d").replace(tzinfo=WITA).astimezone(timezone.utc)
        if end:
            rng["$lt"] = (datetime.strptime(end, "%Y-%m-%d") + timedelta(days=1)).replace(tzinfo=WITA).astimezone(timezone.utc)
    except ValueError:
        raise HTTPException(status_code=422, detail="Format tanggal harus YYYY-MM-DD")
    return {"created_at": rng} if rng else {}


def _delim(sep: str) -> str:
    return ";" if sep == "semicolon" else ","


def _title(kind: str, start: str | None, end: str | None) -> list[str]:
    now = datetime.now(WITA).strftime("%Y-%m-%d %H:%M")
    period = f"{start or 'awal'} s.d. {end or 'sekarang'}"
    return [
        "DINAS PEMBERDAYAAN PEREMPUAN DAN PERLINDUNGAN ANAK KABUPATEN DOMPU",
        kind,
        f"Periode: {period}",
        f"Dicetak: {now} WITA",
    ]


@router.get("/reports/columns")
async def report_columns(actor: dict = Depends(require_perm("reports:export"))):
    return {
        "columns": [{"key": k, "label": v[0]} for k, v in COMPLAINT_COLUMNS.items()],
        "default": DEFAULT_COLUMNS,
    }


@router.get("/reports/complaints.csv")
async def complaints_csv(
    start: str | None = None,
    end: str | None = None,
    status: str | None = None,
    category: str | None = None,
    kecamatan: str | None = None,
    columns: str | None = Query(default=None, description="comma-separated column keys"),
    sep: str = "semicolon",
    header: bool = True,
    actor: dict = Depends(require_perm("reports:export")),
):
    keys = [k for k in (columns.split(",") if columns else DEFAULT_COLUMNS) if k in COMPLAINT_COLUMNS]
    if not keys:
        raise HTTPException(status_code=422, detail="Pilih minimal satu kolom")
    query = _period(start, end)
    if status in STATUSES:
        query["status"] = status
    if category in CATEGORIES:
        query["category"] = category
    if kecamatan in KECAMATAN:
        query["kecamatan"] = kecamatan
    docs = await db.complaints.find(query, {"_id": 0}).sort("created_at", 1).to_list(20000)
    rows = [[COMPLAINT_COLUMNS[k][1](d) for k in keys] for d in docs]  # type: ignore[operator]
    await log_action(actor, "report.export", "report", "complaints", f"{len(rows)} baris, kolom: {','.join(keys)}")
    return _csv_response(
        "laporan-pengaduan-dp3a-dompu.csv",
        [COMPLAINT_COLUMNS[k][0] for k in keys],
        rows,
        _delim(sep),
        _title("LAPORAN DATA PENGADUAN", start, end) if header else None,
    )


@router.get("/reports/summary.csv")
async def summary_csv(
    start: str | None = None,
    end: str | None = None,
    sep: str = "semicolon",
    header: bool = True,
    actor: dict = Depends(require_perm("reports:export")),
):
    match = _period(start, end)
    facets = {
        dim: [{"$group": {"_id": f"${field}", "n": {"$sum": 1}}}, {"$sort": {"n": -1}}]
        for dim, field in (("Kategori", "category"), ("Kecamatan", "kecamatan"), ("Status", "status"))
    }
    result = (await db.complaints.aggregate([{"$match": match}, {"$facet": facets}]).to_list(1))[0]
    rows: list[list] = []
    for dim in ("Kategori", "Kecamatan", "Status"):
        total = sum(r["n"] for r in result[dim])
        for r in result[dim]:
            pct = f"{(r['n'] / total * 100):.1f}".replace(".", ",") if total else "0"
            rows.append([dim, r["_id"] or "-", r["n"], pct])
        rows.append([dim, "TOTAL", total, "100"])
    await log_action(actor, "report.export", "report", "summary", f"{start or ''}..{end or ''}")
    return _csv_response(
        "rekap-pengaduan-dp3a-dompu.csv",
        ["Dimensi", "Nilai", "Jumlah", "Persentase (%)"],
        rows,
        _delim(sep),
        _title("REKAPITULASI PENGADUAN", start, end) if header else None,
    )


@router.get("/reports/stats.csv")
async def stats_csv(sep: str = "semicolon", header: bool = True, actor: dict = Depends(require_perm("reports:export"))):
    stats = await resolve_stats()
    cats = sorted({k for s in stats for k in s.by_category})
    kecs = sorted({k for s in stats for k in s.by_kecamatan})
    head = ["Tahun", "Sumber", "Total Kasus", "Kasus Selesai", "Tingkat Penyelesaian (%)"] + [f"Kategori: {c}" for c in cats] + [f"Kecamatan: {k}" for k in kecs]
    rows = []
    for s in stats:
        rate = f"{(s.resolved_cases / s.total_cases * 100):.1f}".replace(".", ",") if s.total_cases else "0"
        rows.append(
            [s.year, "Otomatis" if s.source == "auto" else "Manual", s.total_cases, s.resolved_cases, rate]
            + [s.by_category.get(c, 0) for c in cats]
            + [s.by_kecamatan.get(k, 0) for k in kecs]
        )
    await log_action(actor, "report.export", "report", "stats", "")
    return _csv_response("statistik-kasus-dp3a-dompu.csv", head, rows, _delim(sep), _title("STATISTIK KASUS PER TAHUN", None, None) if header else None)


@router.get("/reports/audit.csv")
async def audit_csv(
    start: str | None = None,
    end: str | None = None,
    sep: str = "semicolon",
    header: bool = True,
    actor: dict = Depends(require_perm("audit:read")),
):
    period = _period(start, end)
    query = {"ts": period["created_at"]} if period else {}
    docs = await db.audit_logs.find(query, {"_id": 0}).sort("ts", -1).to_list(20000)
    rows = [
        [_fmt_dt(to_utc(d, "ts")["ts"]), d.get("email") or d.get("user_id", ""), d.get("role", ""), d.get("action", ""), d.get("target_type", ""), d.get("target_id", ""), d.get("summary", "")]
        for d in docs
    ]
    await log_action(actor, "report.export", "report", "audit", f"{len(rows)} baris")
    return _csv_response(
        "log-aktivitas-dp3a-dompu.csv",
        ["Waktu (WITA)", "Pengguna", "Peran", "Aksi", "Jenis Data", "ID Data", "Keterangan"],
        rows,
        _delim(sep),
        _title("LOG AKTIVITAS PETUGAS", start, end) if header else None,
    )
