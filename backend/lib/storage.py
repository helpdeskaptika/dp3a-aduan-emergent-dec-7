"""Local file storage for uploaded images."""

import os
from pathlib import Path


APP_NAME = "dp3a-dompu"
DEFAULT_STORAGE_ROOT = Path(__file__).resolve().parents[1] / "uploads"
STORAGE_ROOT = Path(os.environ.get("UPLOAD_DIR", str(DEFAULT_STORAGE_ROOT))).resolve()


def init_storage() -> str:
    """Create the local storage directory when the application starts."""
    STORAGE_ROOT.mkdir(parents=True, exist_ok=True)
    return str(STORAGE_ROOT)


def _safe_path(relative_path: str) -> Path:
    """Resolve a stored path and reject path traversal outside storage."""
    target = (STORAGE_ROOT / relative_path).resolve()
    if target != STORAGE_ROOT and STORAGE_ROOT not in target.parents:
        raise ValueError("Invalid storage path")
    return target


def put_object(path: str, data: bytes, content_type: str) -> dict:
    """Write an object atomically and return metadata for MongoDB."""
    del content_type
    target = _safe_path(path)
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_suffix(target.suffix + ".tmp")
    temporary.write_bytes(data)
    temporary.replace(target)
    return {"path": path, "size": len(data)}


def get_object(path: str) -> tuple[bytes, str]:
    """Read an object from local storage."""
    target = _safe_path(path)
    return target.read_bytes(), ""
