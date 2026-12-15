"""Editable site content (hero, profile, services, contact): public read, superadmin write."""

from datetime import datetime, timezone

from fastapi import APIRouter, Depends

from lib.audit import log_action
from lib.dates import to_utc
from lib.db import db
from lib.roles import require_perm
from lib.site_defaults import DEFAULT_CONTENT
from models.content import SiteContent, SiteContentInput

router = APIRouter()

KEY = {"key": "main"}


@router.get("/content", response_model=SiteContent)
async def get_content():
    doc = await db.site_content.find_one(KEY, {"_id": 0, "key": 0})
    if not doc:
        return SiteContent(**DEFAULT_CONTENT)
    return SiteContent(**to_utc(doc, "updated_at"))


@router.put("/content", response_model=SiteContent)
async def put_content(body: SiteContentInput, actor: dict = Depends(require_perm("content:manage"))):
    doc = {**body.model_dump(), "updated_at": datetime.now(timezone.utc)}
    await db.site_content.update_one(KEY, {"$set": doc}, upsert=True)
    await log_action(actor, "content.update", "content", "main", "Konten halaman diperbarui")
    return SiteContent(**doc)


@router.post("/content/reset", response_model=SiteContent)
async def reset_content(actor: dict = Depends(require_perm("content:manage"))):
    doc = {**DEFAULT_CONTENT, "updated_at": datetime.now(timezone.utc)}
    await db.site_content.update_one(KEY, {"$set": doc}, upsert=True)
    await log_action(actor, "content.reset", "content", "main", "Konten dikembalikan ke bawaan")
    return SiteContent(**doc)
