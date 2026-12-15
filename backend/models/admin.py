"""Pydantic v2 models for the officer console: /me and user management."""

from pydantic import BaseModel, field_validator

from lib.roles import ROLES


class MeResponse(BaseModel):
    user_id: str
    role: str
    email: str | None = None
    permissions: list[str] = []


class UserEntry(BaseModel):
    user_id: str
    role: str
    email: str | None = None
    env: str | None = None


class UsersResponse(BaseModel):
    roles: list[str]
    users: list[UserEntry]


class RoleIn(BaseModel):
    role: str

    @field_validator("role")
    @classmethod
    def known_role(cls, v: str) -> str:
        if v not in ROLES:
            raise ValueError("Peran tidak valid")
        return v
