"""Image uploads for news (superadmin) and public serving through the backend.
Storage has no public URLs; the DB record is the source of truth (soft delete only)."""

import asyncio
import uuid
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile

from lib.audit import log_action
from lib.db import db
from lib.roles import require_perm
from lib.storage import APP_NAME, get_object, put_object
from models.content import UploadOut

router = APIRouter()

MAX_BYTES = 5 * 1024 * 1024


def _sniff(data: bytes) -> tuple[str, str] | None:
    """Trust the bytes, not the browser-supplied content type."""
    if data[:3] == b"\xff\xd8\xff":
        return "jpg", "image/jpeg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return "png", "image/png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp", "image/webp"
    return None


@router.post("/uploads", response_model=UploadOut, status_code=201)
async def upload_image(file: UploadFile = File(...), actor: dict = Depends(require_perm("uploads:create"))):
    data = await file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(status_code=413, detail="Ukuran gambar maksimal 5 MB")
    kind = _sniff(data)
    if not kind:
        raise HTTPException(status_code=415, detail="Format gambar harus JPG, PNG, atau WEBP")
    ext, content_type = kind
    file_id = str(uuid.uuid4())
    try:
        result = await asyncio.to_thread(put_object, f"{APP_NAME}/news/{file_id}.{ext}", data, content_type)
    except Exception:
        raise HTTPException(status_code=502, detail="Penyimpanan file sedang bermasalah, coba lagi")
    await db.files.insert_one(
        {
            "id": file_id,
            "storage_path": result["path"],
            "original_filename": (file.filename or "")[:200],
            "content_type": content_type,
            "size": result.get("size", len(data)),
            "uploaded_by": actor["user_id"],
            "is_deleted": False,
            "created_at": datetime.now(timezone.utc),
        }
    )
    await log_action(actor, "upload.create", "file", file_id, (file.filename or "")[:100])
    return UploadOut(id=file_id, url=f"/api/files/{file_id}", content_type=content_type, size=len(data))


@router.get("/files/{file_id}")
async def serve_file(file_id: str):
    record = await db.files.find_one({"id": file_id, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File tidak ditemukan")
    try:
        data, _ = await asyncio.to_thread(get_object, record["storage_path"])
    except Exception:
        raise HTTPException(status_code=502, detail="File sedang tidak dapat diambil")
    return Response(
        content=data,
        media_type=record["content_type"],
        headers={"Cache-Control": "public, max-age=86400", "X-Content-Type-Options": "nosniff"},
    )
