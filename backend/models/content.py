"""Pydantic v2 models for news/articles, public case statistics, editable site content,
uploads, and the activity log."""

import uuid
from datetime import datetime, timezone
from typing import Literal

from pydantic import BaseModel, Field, field_validator

NEWS_CATEGORIES = ["Edukasi", "Kegiatan", "Regulasi", "Sosialisasi"]
SERVICE_ICONS = [
    "siren", "heart-handshake", "scale", "shield-check", "home", "sprout",
    "phone", "users", "book-open", "stethoscope", "baby", "graduation-cap",
]


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _safe_image_url(v: str) -> str:
    v = v.strip()
    if v and not (v.startswith("/api/files/") or v.lower().startswith("https://")):
        raise ValueError("Gambar harus hasil unggahan atau tautan https://")
    return v


# ── News ─────────────────────────────────────────────────────────────────────

class NewsArticle(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title_id: str
    title_en: str
    slug: str
    summary_id: str
    summary_en: str
    content_id: str
    content_en: str
    category: str
    image_url: str = ""
    author: str = "Humas DP3A Kab. Dompu"
    read_time_minutes: int = 3
    created_at: datetime = Field(default_factory=utcnow)


class NewsInput(BaseModel):
    title_id: str = Field(min_length=5, max_length=200)
    title_en: str = Field(default="", max_length=200)
    summary_id: str = Field(min_length=10, max_length=600)
    summary_en: str = Field(default="", max_length=600)
    content_id: str = Field(min_length=20, max_length=30000)
    content_en: str = Field(default="", max_length=30000)
    category: str
    image_url: str = Field(default="", max_length=500)
    author: str = Field(default="Humas DP3A Kab. Dompu", max_length=120)
    read_time_minutes: int = Field(default=3, ge=1, le=60)

    @field_validator("category")
    @classmethod
    def valid_category(cls, v: str) -> str:
        if v not in NEWS_CATEGORIES:
            raise ValueError("Kategori berita tidak valid")
        return v

    @field_validator("image_url")
    @classmethod
    def valid_image(cls, v: str) -> str:
        return _safe_image_url(v)


# ── Statistics ───────────────────────────────────────────────────────────────

class CaseStat(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    year: int
    source: Literal["manual", "auto"] = "manual"
    total_cases: int
    resolved_cases: int
    by_category: dict[str, int] = {}
    by_kecamatan: dict[str, int] = {}
    updated_at: datetime = Field(default_factory=utcnow)


class CaseStatInput(BaseModel):
    source: Literal["manual", "auto"] = "manual"
    total_cases: int = Field(default=0, ge=0, le=1_000_000)
    resolved_cases: int = Field(default=0, ge=0, le=1_000_000)
    by_category: dict[str, int] = {}
    by_kecamatan: dict[str, int] = {}

    @field_validator("by_category", "by_kecamatan")
    @classmethod
    def non_negative(cls, v: dict[str, int]) -> dict[str, int]:
        if len(v) > 30 or any(n < 0 or len(k) > 60 for k, n in v.items()):
            raise ValueError("Rincian statistik tidak valid")
        return v


class AutoStats(BaseModel):
    """Live figures computed from complaints received through the site."""

    year: int
    total_cases: int
    resolved_cases: int
    by_category: dict[str, int]
    by_kecamatan: dict[str, int]
    by_status: dict[str, int]


# ── Editable site content ────────────────────────────────────────────────────

class BilingualText(BaseModel):
    id: str = Field(default="", max_length=2000)
    en: str = Field(default="", max_length=2000)


class HeroContent(BaseModel):
    title: BilingualText
    subtitle: BilingualText


class AboutContent(BaseModel):
    vision: BilingualText
    missions: list[BilingualText] = Field(default=[], max_length=15)
    structure: list[BilingualText] = Field(default=[], max_length=30)
    legal: list[str] = Field(default=[], max_length=30)


class ServiceContent(BaseModel):
    icon: str
    title: BilingualText
    desc: BilingualText

    @field_validator("icon")
    @classmethod
    def valid_icon(cls, v: str) -> str:
        if v not in SERVICE_ICONS:
            raise ValueError("Ikon layanan tidak valid")
        return v


class ContactContent(BaseModel):
    sapa: str = Field(max_length=30)
    wa: str = Field(max_length=40)
    email: str = Field(max_length=120)
    address: BilingualText
    hours: BilingualText


class BrandingContent(BaseModel):
    logo_url: str = Field(default="", max_length=500)
    name: str = Field(default="DP3A KABUPATEN DOMPU", max_length=80)
    tagline: BilingualText = BilingualText(id="Nusa Tenggara Barat", en="West Nusa Tenggara")

    @field_validator("logo_url")
    @classmethod
    def valid_logo(cls, v: str) -> str:
        return _safe_image_url(v)


class SiteContentInput(BaseModel):
    hero: HeroContent
    about: AboutContent
    services: list[ServiceContent] = Field(max_length=15)
    contact: ContactContent
    # Default keeps content saved before branding existed valid.
    branding: BrandingContent = BrandingContent()


class SiteContent(SiteContentInput):
    updated_at: datetime | None = None


# ── Uploads & activity log ───────────────────────────────────────────────────

class UploadOut(BaseModel):
    id: str
    url: str
    content_type: str
    size: int


class AuditEntry(BaseModel):
    id: str
    ts: datetime
    user_id: str
    email: str | None = None
    role: str
    action: str
    target_type: str
    target_id: str
    summary: str = ""
