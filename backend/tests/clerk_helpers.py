"""Helpers to mint short-lived local session JWTs for tscheck users.

The function name is kept for compatibility with the existing test modules.
No external identity API is contacted.
"""

import json
import os
from pathlib import Path
from datetime import datetime, timedelta, timezone

import jwt


def _load_secret_key() -> str:
    key = os.environ.get("AUTH_SECRET_KEY", "")
    if key:
        return key
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if env_path.exists():
        for line in env_path.read_text().splitlines():
            if line.startswith("AUTH_SECRET_KEY="):
                return line.split("=", 1)[1].strip().strip('"')
    return "dp3a-development-secret-change-me"


SECRET_KEY = _load_secret_key()
_USERS_FILE = "/tmp/clerk_users.json"


def _load_users() -> dict:
    with open(_USERS_FILE) as f:
        return json.load(f)


def mint_jwt(role: str) -> str:
    """Return a fresh local session JWT for the named fixture user."""
    data = _load_users()
    user = data[role]
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {
            "sub": user["id"],
            "email": user.get("email"),
            "iat": now,
            "exp": now + timedelta(minutes=5),
        },
        SECRET_KEY,
        algorithm="HS256",
    )
