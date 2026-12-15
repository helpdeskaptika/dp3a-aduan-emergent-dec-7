"""News & educational articles: public read, superadmin CRUD (soft delete)."""

import re
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query

from lib.audit import log_action
from lib.db import db
from lib.dates import to_utc
from lib.roles import require_perm
from models.content import NewsArticle, NewsInput

router = APIRouter()

LIVE = {"is_deleted": {"$ne": True}}


def _normalise(doc: dict) -> dict:
    return to_utc(doc, "created_at")


def _slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug[:80].strip("-") or "artikel"


async def _unique_slug(base: str) -> str:
    slug, n = base, 2
    while await db.news.find_one({"slug": slug}, {"_id": 1}):
        slug, n = f"{base}-{n}", n + 1
    return slug


def _fill_en(data: dict) -> dict:
    """English is optional for officers: fall back to the Indonesian text."""
    for field in ("title", "summary", "content"):
        if not data[f"{field}_en"].strip():
            data[f"{field}_en"] = data[f"{field}_id"]
    return data


@router.get("/news", response_model=list[NewsArticle])
async def list_news(category: str | None = Query(default=None)):
    query: dict = {**LIVE}
    if category:
        query["category"] = category
    docs = await db.news.find(query).sort("created_at", -1).to_list(200)
    return [NewsArticle(**_normalise(d)) for d in docs]


@router.get("/news/{slug}", response_model=NewsArticle)
async def get_news(slug: str):
    doc = await db.news.find_one({"slug": slug, **LIVE})
    if not doc:
        raise HTTPException(status_code=404, detail="Artikel tidak ditemukan")
    return NewsArticle(**_normalise(doc))


@router.post("/news", response_model=NewsArticle, status_code=201)
async def create_news(body: NewsInput, actor: dict = Depends(require_perm("news:manage"))):
    data = _fill_en(body.model_dump())
    article = NewsArticle(**data, slug=await _unique_slug(_slugify(data["title_id"])))
    await db.news.insert_one({**article.model_dump(), "is_deleted": False})
    await log_action(actor, "news.create", "news", article.id, article.title_id)
    return article


@router.put("/news/{news_id}", response_model=NewsArticle)
async def update_news(news_id: str, body: NewsInput, actor: dict = Depends(require_perm("news:manage"))):
    current = await db.news.find_one({"id": news_id, **LIVE})
    if not current:
        raise HTTPException(status_code=404, detail="Artikel tidak ditemukan")
    data = _fill_en(body.model_dump())
    # The slug stays stable so shared links keep working after an edit.
    await db.news.update_one({"id": news_id}, {"$set": {**data, "updated_at": datetime.now(timezone.utc)}})
    await log_action(actor, "news.update", "news", news_id, data["title_id"])
    doc = await db.news.find_one({"id": news_id})
    return NewsArticle(**_normalise(doc))


@router.delete("/news/{news_id}", status_code=204)
async def delete_news(news_id: str, actor: dict = Depends(require_perm("news:manage"))):
    current = await db.news.find_one({"id": news_id, **LIVE})
    if not current:
        raise HTTPException(status_code=404, detail="Artikel tidak ditemukan")
    # Soft delete: the record stays for the audit trail; its slug is freed for reuse.
    await db.news.update_one(
        {"id": news_id},
        {"$set": {"is_deleted": True, "deleted_at": datetime.now(timezone.utc), "slug": f"{current['slug']}--deleted-{uuid.uuid4().hex[:6]}"}},
    )
    await log_action(actor, "news.delete", "news", news_id, current.get("title_id", ""))
