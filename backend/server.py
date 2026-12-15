import asyncio
from contextlib import asynccontextmanager, suppress
from fastapi import FastAPI, APIRouter
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List
import uuid
from datetime import datetime


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
from lib.db import client, db, ensure_indexes

# Resource routers (each exports its own APIRouter, folded into api_router below)
from routers.complaints import router as complaints_router
from routers.news import router as news_router
from routers.stats import router as stats_router
from routers.admin import router as admin_router
from routers.content import router as content_router
from routers.uploads import router as uploads_router
from routers.reports import router as reports_router

# Local MongoDB-backed authentication. No external identity provider is needed.
from local_auth import auth_router


# Startup runs before the yield, shutdown after it. Add your own setup/teardown here.
@asynccontextmanager
async def lifespan(app: FastAPI):
    from lib.roles import RETIRED_ROLES, promote_bootstrap_superadmins
    from lib.storage import init_storage

    for old, new in RETIRED_ROLES.items():  # empty today; kept so a future rename migrates at boot
        await db.users.update_many({"role": old}, {"$set": {"role": new}})
    app.state.index_task = asyncio.create_task(ensure_indexes())  # background: a big index build must not block boot
    app.state.role_task = asyncio.create_task(promote_bootstrap_superadmins())

    async def _init_storage() -> None:
        try:
            await asyncio.to_thread(init_storage)
            logger.info("Object storage initialized")
        except Exception as exc:  # uploads retry init on first use
            logger.error("Object storage init failed: %s", exc)

    app.state.storage_task = asyncio.create_task(_init_storage())
    yield
    app.state.index_task.cancel()  # stop a build still running before its client closes
    with suppress(asyncio.CancelledError):
        await app.state.index_task
    client.close()


# Create the main app without a prefix
app = FastAPI(lifespan=lifespan)

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)

class StatusCheckCreate(BaseModel):
    client_name: str

# Add your routes to the router instead of directly to app
@api_router.get("/")
async def root():
    return {"message": "Hello World"}

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)
    _ = await db.status_checks.insert_one(status_obj.model_dump())
    return status_obj

@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    status_checks = await db.status_checks.find().to_list(1000)
    return [StatusCheck(**status_check) for status_check in status_checks]

# Mount the resource routers under /api
api_router.include_router(complaints_router)
api_router.include_router(news_router)
api_router.include_router(stats_router)
api_router.include_router(admin_router)
api_router.include_router(content_router)
api_router.include_router(uploads_router)
api_router.include_router(reports_router)

# Include the router in the main app
app.include_router(api_router)

# Local authentication routes: /api/auth/{register,login,logout,session}
app.include_router(auth_router)

_cors_origins = [o.strip() for o in os.environ.get('CORS_ORIGINS', '*').split(',') if o.strip()]
app.add_middleware(
    CORSMiddleware,
    # The frontend calls /api same-origin with a Bearer token, so credentialed CORS is
    # never needed. With a wildcard list, credentials stay off: Starlette would otherwise
    # echo any caller's Origin together with Allow-Credentials: true.
    allow_credentials="*" not in _cors_origins,
    allow_origins=_cors_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)
