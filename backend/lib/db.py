"""Shared Mongo handle — import `client`/`db` from here (server.py, routers, seed.py)."""

import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient
from pymongo import ASCENDING, DESCENDING, IndexModel

load_dotenv(Path(__file__).parent.parent / ".env")

mongo_url = os.environ.get("MONGO_URL", "mongodb://localhost:27017")
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ.get("DB_NAME", "dp3a_dompu")]

logger = logging.getLogger(__name__)

# One entry per collection: every field a route filters, sorts, or dedupes on. Applied by ensure_indexes() at startup.
INDEXES: dict[str, list[IndexModel]] = {
    "status_checks": [IndexModel([("timestamp", DESCENDING)], name="timestamp_desc")],
    "complaints": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("ticket_number", ASCENDING)], name="ticket_number", unique=True),
        IndexModel([("status", ASCENDING), ("created_at", DESCENDING)], name="status_created"),
        IndexModel([("category", ASCENDING), ("created_at", DESCENDING)], name="category_created"),
        IndexModel([("kecamatan", ASCENDING)], name="kecamatan"),
    ],
    "news": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("slug", ASCENDING)], name="slug", unique=True),
        IndexModel([("category", ASCENDING), ("created_at", DESCENDING)], name="category_created"),
    ],
    "case_statistics": [
        IndexModel([("id", ASCENDING)], name="id", unique=True),
        IndexModel([("year", ASCENDING)], name="year", unique=True),
    ],
    "users": [
        IndexModel([("user_id", ASCENDING)], name="user_id", unique=True),
        IndexModel([("email", ASCENDING)], name="email_unique", unique=True, sparse=True),
    ],
    "audit_logs": [IndexModel([("ts", DESCENDING)], name="ts_desc")],
    "files": [IndexModel([("id", ASCENDING)], name="id", unique=True)],
    "site_content": [IndexModel([("key", ASCENDING)], name="key", unique=True)],
    # Throttle counters + audit trail for public endpoints (lib/ratelimit.py); TTL-expired.
    "tracking_logs": [
        IndexModel([("ip", ASCENDING), ("ts", DESCENDING)], name="ip_ts"),
        IndexModel([("found", ASCENDING), ("ts", DESCENDING)], name="found_ts"),
        IndexModel([("ts", ASCENDING)], name="ts_ttl", expireAfterSeconds=30 * 24 * 3600),
    ],
    "submission_logs": [
        IndexModel([("ip", ASCENDING), ("ts", DESCENDING)], name="ip_ts"),
        IndexModel([("ts", ASCENDING)], name="ts_ttl", expireAfterSeconds=30 * 24 * 3600),
    ],
}


async def ensure_indexes() -> None:
    for collection, models in INDEXES.items():
        for model in models:  # one at a time so a bad spec skips only itself
            try:
                await db[collection].create_indexes([model])
            except Exception as exc:  # never block boot on an index; the log line names what to fix
                logger.error("ensure_indexes(%s.%s): %s", collection, model.document["name"], exc)
