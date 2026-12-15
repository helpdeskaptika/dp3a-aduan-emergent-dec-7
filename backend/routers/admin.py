"""Officer console support: who am I, user (petugas) role management, activity log."""

from fastapi import APIRouter, Depends, HTTPException, Query

from lib.audit import log_action
from lib.dates import to_utc
from lib.db import db
from lib.roles import (
    IN_ENV,
    RANK,
    ROLES,
    current_member,
    effective_role,
    permissions_for,
    require_perm,
)
from models.admin import MeResponse, RoleIn, UserEntry, UsersResponse
from models.content import AuditEntry

router = APIRouter()


@router.get("/me", response_model=MeResponse)
async def me(member: dict = Depends(current_member)):
    return MeResponse(
        user_id=member["user_id"],
        role=member["role"],
        email=member.get("email"),
        permissions=permissions_for(member["role"]),
    )


@router.get("/users", response_model=UsersResponse)
async def list_users(actor: dict = Depends(require_perm("users:manage"))):
    people = await db.users.find(IN_ENV, {"_id": 0, "password_hash": 0}).to_list(1000)
    users = [
        UserEntry(
            user_id=p.get("user_id", ""),
            role=effective_role(p.get("role")),
            email=p.get("email"),
            env=p.get("env"),
        )
        for p in people
    ]
    # A principal may only grant roles up to their own rank.
    return UsersResponse(roles=[r for r in ROLES if RANK[r] <= RANK[actor["role"]]], users=users)


@router.patch("/users/{user_id}/role", response_model=UserEntry)
async def set_role(user_id: str, body: RoleIn, actor: dict = Depends(require_perm("users:manage"))):
    if RANK[body.role] > RANK[actor["role"]]:
        raise HTTPException(status_code=403, detail="Not allowed")
    target = await db.users.find_one({"user_id": user_id, **IN_ENV}, {"_id": 0, "password_hash": 0})
    if target is None:
        raise HTTPException(status_code=404, detail="User not found")
    current = effective_role(target.get("role"))
    if (
        current == "superadmin"
        and body.role != "superadmin"
        and await db.users.count_documents({"role": "superadmin", **IN_ENV}) <= 1
    ):
        raise HTTPException(status_code=409, detail="Minimal harus ada satu superadmin")
    await db.users.update_one({"user_id": user_id}, {"$set": {"role": body.role}})
    email = target.get("email")
    await log_action(actor, "user.role_change", "user", user_id, f"{email or user_id}: {current} → {body.role}")
    return UserEntry(user_id=user_id, role=body.role, email=email, env=target.get("env"))


@router.get("/audit", response_model=list[AuditEntry])
async def list_audit(
    limit: int = Query(default=200, ge=1, le=1000),
    actor: dict = Depends(require_perm("audit:read")),
):
    docs = await db.audit_logs.find({}, {"_id": 0}).sort("ts", -1).to_list(limit)
    return [AuditEntry(**to_utc(d, "ts")) for d in docs]
