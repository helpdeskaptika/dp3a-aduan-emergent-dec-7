"""Pydantic v2 models for the complaint (pengaduan) domain."""

import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, EmailStr, Field, field_validator, model_validator

CATEGORIES = [
    "KDRT",
    "Kekerasan Seksual",
    "Perlindungan Anak",
    "Trafficking/TPPO",
    "Penelantaran & Eksploitasi",
    "Diskriminasi",
    "Lainnya",
]
KECAMATAN = ["Dompu", "Woja", "Hu'u", "Kempo", "Kilo", "Manggelewa", "Pajo", "Pekat"]
STATUSES = ["Baru", "Diverifikasi", "Dalam Proses", "Selesai", "Ditolak"]
PRIORITIES = ["Tinggi", "Sedang", "Rendah"]
VICTIM_CATEGORIES = ["Perempuan Dewasa", "Anak Laki-laki", "Anak Perempuan", "Lainnya"]


def utcnow() -> datetime:
    """Aware UTC — never naive: Pydantic then serialises with the offset."""
    return datetime.now(timezone.utc)


class HistoryLog(BaseModel):
    timestamp: datetime = Field(default_factory=utcnow)
    status: str = ""
    updated_by: str = "Sistem"
    note: str = ""


class ComplaintCreate(BaseModel):
    is_anonymous: bool = False
    reporter_name: str | None = Field(default=None, max_length=120)
    reporter_phone: str | None = Field(default=None, max_length=30)
    reporter_email: EmailStr | None = None
    victim_category: str = "Lainnya"
    category: str
    kecamatan: str
    incident_date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    chronology: str
    evidence_links: list[str] = Field(default=[], max_length=5)
    needs_emergency_shelter: bool = False
    needs_psychological_aid: bool = False
    needs_legal_aid: bool = False

    @field_validator("evidence_links")
    @classmethod
    def safe_links(cls, v: list[str]) -> list[str]:
        # Officers click these — only plain web links, never javascript:/data: URLs.
        cleaned = [link.strip() for link in v if link.strip()]
        for link in cleaned:
            if len(link) > 500 or not link.lower().startswith(("http://", "https://")):
                raise ValueError("Tautan bukti harus diawali http:// atau https:// (maks. 500 karakter)")
        return cleaned

    @field_validator("category")
    @classmethod
    def valid_category(cls, v: str) -> str:
        if v not in CATEGORIES:
            raise ValueError("Kategori pengaduan tidak valid")
        return v

    @field_validator("victim_category")
    @classmethod
    def valid_victim(cls, v: str) -> str:
        if v not in VICTIM_CATEGORIES:
            raise ValueError("Kategori korban tidak valid")
        return v

    @field_validator("kecamatan")
    @classmethod
    def valid_kecamatan(cls, v: str) -> str:
        if v not in KECAMATAN:
            raise ValueError("Kecamatan tidak valid")
        return v

    @field_validator("chronology")
    @classmethod
    def chronology_min(cls, v: str) -> str:
        if len(v.strip()) < 20:
            raise ValueError("Kronologi minimal 20 karakter")
        if len(v) > 5000:
            raise ValueError("Kronologi maksimal 5000 karakter")
        return v.strip()

    @model_validator(mode="after")
    def identity_required_when_not_anonymous(self) -> "ComplaintCreate":
        if not self.is_anonymous and not (self.reporter_name and self.reporter_name.strip()):
            raise ValueError("Nama pelapor wajib diisi untuk laporan beridentitas")
        return self


class Complaint(BaseModel):
    """Full record — officers only, never returned through a public route."""

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ticket_number: str
    is_anonymous: bool = False
    reporter_name: str | None = None
    reporter_phone: str | None = None
    reporter_email: str | None = None
    victim_category: str
    category: str
    kecamatan: str
    incident_date: str
    chronology: str
    evidence_links: list[str] = []
    needs_emergency_shelter: bool = False
    needs_psychological_aid: bool = False
    needs_legal_aid: bool = False
    status: str = "Baru"
    priority: str = "Sedang"
    officer_notes: str = ""
    history_logs: list[HistoryLog] = []
    created_at: datetime = Field(default_factory=utcnow)
    updated_at: datetime = Field(default_factory=utcnow)


class ComplaintPublic(BaseModel):
    """What anyone holding the ticket number sees — no reporter identity and no
    chronology (the victim's story stays officer-only)."""

    ticket_number: str
    category: str
    kecamatan: str
    incident_date: str
    status: str
    priority: str
    officer_notes: str
    history_logs: list[HistoryLog] = []
    created_at: datetime
    updated_at: datetime


class ComplaintUpdate(BaseModel):
    status: str | None = None
    priority: str | None = None
    officer_notes: str | None = Field(default=None, max_length=3000)

    @field_validator("status")
    @classmethod
    def valid_status(cls, v: str | None) -> str | None:
        if v is not None and v not in STATUSES:
            raise ValueError("Status tidak valid")
        return v

    @field_validator("priority")
    @classmethod
    def valid_priority(cls, v: str | None) -> str | None:
        if v is not None and v not in PRIORITIES:
            raise ValueError("Prioritas tidak valid")
        return v
