"""Case statistics: public read (manual rows, or rows set to auto = live from complaints),
superadmin upsert/remove per year, live auto figures for the dashboard."""

from datetime import datetime, timezone
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query

from lib.audit import log_action
from lib.db import db
from lib.dates import to_utc
from lib.roles import require_perm
from models.content import AutoStats, CaseStat, CaseStatInput

router = APIRouter()


def _year_range(year: int) -> dict:
    return {
        "$gte": datetime(year, 1, 1, tzinfo=timezone.utc),
        "$lt": datetime(year + 1, 1, 1, tzinfo=timezone.utc),
    }


async def compute_auto_stats(year: int) -> AutoStats:
    """Counts complaints received through the site in `year`. Rejected (Ditolak)
    reports are not cases; resolved = Selesai."""
    pipeline = [
        {"$match": {"created_at": _year_range(year)}},
        {
            "$facet": {
                "status": [{"$group": {"_id": "$status", "n": {"$sum": 1}}}],
                "category": [{"$match": {"status": {"$ne": "Ditolak"}}}, {"$group": {"_id": "$category", "n": {"$sum": 1}}}],
                "kecamatan": [{"$match": {"status": {"$ne": "Ditolak"}}}, {"$group": {"_id": "$kecamatan", "n": {"$sum": 1}}}],
            }
        },
    ]
    result = (await db.complaints.aggregate(pipeline).to_list(1))[0]
    as_map = lambda rows: {r["_id"]: r["n"] for r in rows if r["_id"]}  # noqa: E731
    by_status = as_map(result["status"])
    total = sum(n for s, n in by_status.items() if s != "Ditolak")
    return AutoStats(
        year=year,
        total_cases=total,
        resolved_cases=by_status.get("Selesai", 0),
        by_category=as_map(result["category"]),
        by_kecamatan=as_map(result["kecamatan"]),
        by_status=by_status,
    )


async def resolve_stats() -> list[CaseStat]:
    docs = await db.case_statistics.find().sort("year", 1).to_list(100)
    rows: list[CaseStat] = []
    for d in docs:
        row = CaseStat(**to_utc(d, "updated_at"))
        if row.source == "auto":
            auto = await compute_auto_stats(row.year)
            row = row.model_copy(
                update={
                    "total_cases": auto.total_cases,
                    "resolved_cases": auto.resolved_cases,
                    "by_category": auto.by_category,
                    "by_kecamatan": auto.by_kecamatan,
                }
            )
        rows.append(row)
    return rows


@router.get("/stats", response_model=list[CaseStat])
async def get_stats():
    return await resolve_stats()


@router.get("/stats/auto", response_model=AutoStats)
async def get_auto_stats(
    year: int = Query(default_factory=lambda: datetime.now(timezone.utc).year, ge=2000, le=2100),
    actor: dict = Depends(require_perm("dashboard:read")),
):
    return await compute_auto_stats(year)


@router.put("/stats/{year}", response_model=CaseStat)
async def upsert_stats(year: int, body: CaseStatInput, actor: dict = Depends(require_perm("stats:manage"))):
    if not 2000 <= year <= 2100:
        raise HTTPException(status_code=422, detail="Tahun tidak valid")
    if body.resolved_cases > body.total_cases and body.source == "manual":
        raise HTTPException(status_code=422, detail="Kasus selesai tidak boleh melebihi total kasus")
    existing = await db.case_statistics.find_one({"year": year})
    row = CaseStat(
        **body.model_dump(),
        year=year,
        id=existing["id"] if existing else str(uuid.uuid4()),
    )
    await db.case_statistics.update_one({"year": year}, {"$set": row.model_dump()}, upsert=True)
    await log_action(actor, "stats.upsert", "stats", str(year), f"{body.source}: total {body.total_cases}, selesai {body.resolved_cases}")
    return row


@router.delete("/stats/{year}", status_code=204)
async def delete_stats(year: int, actor: dict = Depends(require_perm("stats:manage"))):
    # Narrow, explicit superadmin action on a single derived summary row.
    result = await db.case_statistics.delete_one({"year": year})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Data tahun tersebut tidak ditemukan")
    await log_action(actor, "stats.delete", "stats", str(year), "")
