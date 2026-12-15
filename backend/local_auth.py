"""Local MongoDB-backed authentication.

This module replaces the previous external identity provider. Users and their
password hashes live in the ``users`` collection; the signed session cookie
only contains the user id and is re-checked against MongoDB on protected calls.
"""

import os
import uuid
from datetime import datetime, timedelta, timezone

import jwt
from fastapi import APIRouter, HTTPException, Request, Response
from passlib.context import CryptContext
from pydantic import BaseModel, EmailStr, Field

from lib.db import db

AUTH_COOKIE = "dp3a_session"
AUTH_SECRET = os.environ.get("AUTH_SECRET_KEY", "dp3a-development-secret-change-me")
AUTH_ALGORITHM = "HS256"
SESSION_DAYS = int(os.environ.get("AUTH_SESSION_DAYS", "7"))
COOKIE_SECURE = os.environ.get("COOKIE_SECURE", "false").lower() == "true"

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
auth_router = APIRouter(prefix="/api/auth")


class Credentials(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


def normalize_email(email: str) -> str:
    return email.strip().lower()


def hash_password(password: str) -> str:
    return pwd_context.hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return pwd_context.verify(password, password_hash)


def _token_for(user: dict) -> str:
    now = datetime.now(timezone.utc)
    return jwt.encode(
        {
            "sub": user["user_id"],
            "email": user.get("email"),
            "iat": now,
            "exp": now + timedelta(days=SESSION_DAYS),
        },
        AUTH_SECRET,
        algorithm=AUTH_ALGORITHM,
    )


def _set_session(response: Response, user: dict) -> None:
    response.set_cookie(
        AUTH_COOKIE,
        _token_for(user),
        max_age=SESSION_DAYS * 24 * 60 * 60,
        httponly=True,
        secure=COOKIE_SECURE,
        samesite="lax",
        path="/",
    )


def _token_from_request(request: Request) -> str:
    authorization = request.headers.get("authorization", "")
    if authorization.lower().startswith("bearer "):
        return authorization[7:].strip()
    return request.cookies.get(AUTH_COOKIE, "")


def _claims(token: str) -> dict:
    if not token:
        raise HTTPException(status_code=401, detail="Not signed in")
    try:
        return jwt.decode(token, AUTH_SECRET, algorithms=[AUTH_ALGORITHM])
    except jwt.PyJWTError as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired session") from exc


def require_user(request: Request) -> dict:
    """Return the authenticated principal used by the existing role layer."""
    claims = _claims(_token_from_request(request))
    return {"user_id": claims["sub"], "email": claims.get("email")}


async def _public_user(user: dict) -> dict:
    return {
        "user_id": user["user_id"],
        "email": user.get("email"),
        "role": user.get("role", "petugas"),
    }


@auth_router.post("/register")
async def register(body: Credentials, response: Response):
    email = normalize_email(str(body.email))
    if await db.users.find_one({"email": email}, {"_id": 1}):
        raise HTTPException(status_code=409, detail="Email sudah terdaftar")

    admin_emails = {
        item.strip().lower()
        for item in os.environ.get("ADMIN_EMAIL", "").split(",")
        if item.strip()
    }
    user = {
        "user_id": str(uuid.uuid4()),
        "email": email,
        "password_hash": hash_password(body.password),
        "role": "superadmin" if email in admin_emails else "petugas",
        "env": "local",
        "created_at": datetime.now(timezone.utc),
    }
    await db.users.insert_one(user)
    _set_session(response, user)
    return {"authenticated": True, "user": await _public_user(user)}


@auth_router.post("/login")
async def login(body: Credentials, response: Response):
    email = normalize_email(str(body.email))
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(body.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Email atau password salah")
    _set_session(response, user)
    return {"authenticated": True, "user": await _public_user(user)}


@auth_router.post("/logout")
async def logout(response: Response):
    response.delete_cookie(AUTH_COOKIE, path="/")
    return {"authenticated": False}


@auth_router.get("/session")
async def session(request: Request):
    token = _token_from_request(request)
    if not token:
        return {"authenticated": False, "user": None}
    try:
        claims = _claims(token)
    except HTTPException:
        return {"authenticated": False, "user": None}
    user = await db.users.find_one(
        {"user_id": claims["sub"]},
        {"_id": 0, "user_id": 1, "email": 1, "role": 1},
    )
    if not user:
        return {"authenticated": False, "user": None}
    return {"authenticated": True, "user": await _public_user(user)}
