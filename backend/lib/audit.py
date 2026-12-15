"""Activity log: who changed what in the officer console (exported as CSV by superadmin)."""

import uuid
from datetime import datetime, timezone

from lib.db import db


async def log_action(member: dict, action: str, target_type: str, target_id: str, summary: str = "") -> None:
    await db.audit_logs.insert_one(
        {
            "id": str(uuid.uuid4()),
            "ts": datetime.now(timezone.utc),
            "user_id": member.get("user_id", ""),
            "email": member.get("email"),
            "role": member.get("role", ""),
            "action": action,
            "target_type": target_type,
            "target_id": target_id,
            "summary": summary[:500],
        }
    )
