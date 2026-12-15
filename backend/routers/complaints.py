"""Pengaduan (complaint) routes: public submit + ticket tracking, officer triage."""

import logging
import re
import secrets
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from lib.db import db
from lib.dates import to_utc
from lib.ratelimit import check_submit_allowed, check_track_allowed, client_ip, log_submit, log_track
from lib.audit import log_action
from lib.roles import require_perm
from models.complaint import (
    Complaint,
    ComplaintCreate,
    ComplaintPublic,
    ComplaintUpdate,
    HistoryLog,
)

router = APIRouter()
logger = logging.getLogger("dp3a.complaints")


def _normalise(doc: dict) -> dict:
    """Motor hands naive datetimes back on read — normalise before Pydantic sees them."""
    to_utc(doc, "created_at", "updated_at")
    for log in doc.get("history_logs") or []:
        ts = log.get("timestamp")
        if isinstance(ts, datetime) and ts.tzinfo is None:
            log["timestamp"] = ts.replace(tzinfo=timezone.utc)
    return doc


# No 0/O/1/I so tickets survive being read aloud or handwritten. 32^10 ≈ 10^15 values — not guessable.
_TICKET_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def _new_ticket() -> str:
    year = datetime.now(timezone.utc).year
    part = lambda: "".join(secrets.choice(_TICKET_ALPHABET) for _ in range(5))  # noqa: E731
    return f"DPU-{year}-{part()}-{part()}"


@router.post("/complaints", response_model=ComplaintPublic, status_code=201)
async def create_complaint(input: ComplaintCreate, request: Request):
    ip = client_ip(request)
    await check_submit_allowed(ip)
    data = input.model_dump()
    if data["is_anonymous"]:
        # An anonymous report never stores identity, not even as empty strings.
        data["reporter_name"] = None
        data["reporter_phone"] = None
        data["reporter_email"] = None
    now = datetime.now(timezone.utc)
    data.update(
        id=str(uuid.uuid4()),
        status="Baru",
        priority="Sedang",
        officer_notes="",
        created_at=now,
        updated_at=now,
        history_logs=[
            HistoryLog(
                timestamp=now,
                status="Baru",
                updated_by="Sistem",
                note="Laporan diterima sistem. Menunggu verifikasi petugas UPTD PPA (maks. 1x24 jam).",
            ).model_dump()
        ],
    )
    for _ in range(5):  # ticket numbers are unique — retry the rare collision
        data["ticket_number"] = _new_ticket()
        try:
            await db.complaints.insert_one(dict(data))
        except DuplicateKeyError:
            continue
        break
    else:
        raise HTTPException(status_code=500, detail="Gagal membuat nomor tiket, silakan coba lagi")
    await log_submit(ip, data["ticket_number"])
    return ComplaintPublic(**data)


@router.get("/complaints/track/{ticket_number}", response_model=ComplaintPublic)
async def track_complaint(ticket_number: str, request: Request):
    ip = client_ip(request)
    await check_track_allowed(ip)
    ticket = ticket_number.strip().upper()[:40]
    doc = await db.complaints.find_one({"ticket_number": ticket})
    await log_track(ip, ticket, doc is not None)
    if not doc:
        logger.warning("tracking miss ticket=%s ip=%s", ticket, ip)
        raise HTTPException(status_code=404, detail="Nomor tiket tidak ditemukan")
    return ComplaintPublic(**_normalise(doc))


@router.get("/complaints", response_model=list[Complaint])
async def list_complaints(
    status: str | None = Query(default=None),
    category: str | None = Query(default=None),
    kecamatan: str | None = Query(default=None),
    q: str | None = Query(default=None),
    admin: dict = Depends(require_perm("complaints:read")),
):
    query: dict = {}
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if kecamatan:
        query["kecamatan"] = kecamatan
    if q and q.strip():
        # Escaped: the search box is literal text, never a regex (ReDoS / injection).
        rx = {"$regex": re.escape(q.strip()[:100]), "$options": "i"}
        query["$or"] = [{"ticket_number": rx}, {"chronology": rx}, {"reporter_name": rx}]
    docs = await db.complaints.find(query).sort("created_at", -1).to_list(1000)
    return [Complaint(**_normalise(d)) for d in docs]


@router.get("/complaints/{complaint_id}", response_model=Complaint)
async def get_complaint(complaint_id: str, admin: dict = Depends(require_perm("complaints:read"))):
    doc = await db.complaints.find_one({"id": complaint_id})
    if not doc:
        raise HTTPException(status_code=404, detail="Pengaduan tidak ditemukan")
    return Complaint(**_normalise(doc))


@router.patch("/complaints/{complaint_id}", response_model=Complaint)
async def update_complaint(complaint_id: str, input: ComplaintUpdate, admin: dict = Depends(require_perm("complaints:update"))):
    current = await db.complaints.find_one({"id": complaint_id})
    if not current:
        raise HTTPException(status_code=404, detail="Pengaduan tidak ditemukan")
    now = datetime.now(timezone.utc)
    updates: dict = {"updated_at": now}
    push: dict = {}
    if input.status and input.status != current.get("status"):
        updates["status"] = input.status
        push["history_logs"] = HistoryLog(
            timestamp=now,
            status=input.status,
            updated_by="Petugas UPTD PPA",
            note=input.officer_notes or "",
        ).model_dump()
    if input.priority:
        updates["priority"] = input.priority
    if input.officer_notes is not None:
        updates["officer_notes"] = input.officer_notes
    doc = await db.complaints.find_one_and_update(
        {"id": complaint_id},
        {"$set": updates, **({"$push": push} if push else {})},
        return_document=ReturnDocument.AFTER,
    )
    changes = ", ".join(f"{k}={v}" for k, v in updates.items() if k in ("status", "priority"))
    await log_action(admin, "complaint.update", "complaint", doc["ticket_number"], changes or "tanggapan diperbarui")
    return Complaint(**_normalise(doc))
