"""Role-based access on top of local MongoDB auth — who may do what in the officer console.

Three roles, ranked: superadmin > admin > petugas.
- superadmin: everything — site content, news, statistics, users, audit log, plus all admin rights.
- admin: complaint triage + CSV reports.
- petugas: signed in, awaiting promotion (no data access).

The role LIST and PERMISSIONS are code (ship on every publish); each person's role is a
`users` docs are keyed by a generated local user_id. Emails in ADMIN_EMAIL are
treated as bootstrap superadmins when they register.
"""

import logging
import os

from fastapi import Depends, HTTPException
from pymongo import ReturnDocument

from local_auth import require_user
from lib.db import db

logger = logging.getLogger("dp3a.roles")

ROLES = ["superadmin", "admin", "petugas"]
DEFAULT_ROLE = "petugas"
RETIRED_ROLES: dict[str, str] = {}  # removed role -> role its people move to
RANK = {r: len(ROLES) - i for i, r in enumerate(ROLES)}

ADMIN_PERMS = {
    "dashboard:read",
    "complaints:read",
    "complaints:update",
    "reports:export",
}
SUPERADMIN_PERMS = ADMIN_PERMS | {
    "content:manage",
    "news:manage",
    "stats:manage",
    "uploads:create",
    "users:manage",
    "audit:read",
}
PERMISSIONS: dict[str, set[str]] = {
    "superadmin": SUPERADMIN_PERMS,
    "admin": ADMIN_PERMS,
    "petugas": set(),
}

# All local users share one database namespace; this also keeps old env filtering
# behavior predictable for deployments upgraded from an earlier version.
ENV = "local"
IN_ENV = {"env": {"$in": [ENV, None]}}


def effective_role(role: str | None) -> str:
    role = RETIRED_ROLES.get(role or "", role or "")
    return role if role in ROLES else DEFAULT_ROLE


def permissions_for(role: str) -> list[str]:
    return sorted(PERMISSIONS.get(effective_role(role), set()))


def _admin_emails() -> set[str]:
    return {e.strip().lower() for e in os.environ.get("ADMIN_EMAIL", "").split(",") if e.strip()}


async def promote_bootstrap_superadmins() -> None:
    """Promote configured local bootstrap emails without calling an external API."""
    admins = _admin_emails()
    if not admins:
        return
    result = await db.users.update_many(
        {"email": {"$in": list(admins)}, "role": {"$in": ["admin", "petugas", None]}, **IN_ENV},
        {"$set": {"role": "superadmin", "env": ENV}},
    )
    if result.modified_count:
        logger.info("promoted %s configured bootstrap user(s) to superadmin", result.modified_count)


async def current_member(user: dict = Depends(require_user)) -> dict:
    uid = user["user_id"]
    member = await db.users.find_one({"user_id": uid}, {"_id": 0, "password_hash": 0})
    if member is None or not member.get("role"):
        role = "superadmin" if user.get("email", "").lower() in _admin_emails() else DEFAULT_ROLE
        email = user.get("email")
        member = await db.users.find_one_and_update(
            {"user_id": uid},
            {"$setOnInsert": {"user_id": uid, "role": role, "email": email, "env": ENV}},
            upsert=True,
            projection={"_id": 0, "password_hash": 0},
            return_document=ReturnDocument.AFTER,
        )
    if member.get("email") != user.get("email") or member.get("env") != ENV:
        await db.users.update_one({"user_id": uid}, {"$set": {"email": user.get("email"), "env": ENV}})
        member = {**member, "env": ENV}
    return {**member, "env": ENV, "role": effective_role(member.get("role"))}


def require_perm(permission: str):
    """FastAPI dependency: the signed-in member, or 403 when their role lacks `permission`."""

    async def check(member: dict = Depends(current_member)) -> dict:
        if permission not in PERMISSIONS.get(member["role"], set()):
            raise HTTPException(status_code=403, detail="Not allowed")
        return member

    return check
