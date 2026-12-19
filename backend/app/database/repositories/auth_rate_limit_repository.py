"""MongoDB-backed fixed-window authentication request limits."""

import hashlib
from dataclasses import dataclass
from datetime import datetime, timezone

from pymongo import ReturnDocument
from pymongo.errors import DuplicateKeyError

from app.database.collections import get_auth_rate_limits_collection


@dataclass(frozen=True)
class RateLimitResult:
    allowed: bool
    retry_after: int


def consume_rate_limit(
    scope: str,
    identity: str,
    limit: int,
    window_seconds: int,
) -> RateLimitResult:
    """Atomically increment one window; persist no raw email or IP address."""
    if limit <= 0 or window_seconds <= 0:
        raise ValueError("Rate limit parameters must be positive.")

    now = int(datetime.now(timezone.utc).timestamp())
    start = now - now % window_seconds
    end = start + window_seconds

    key = hashlib.sha256(
        f"{scope}\0{identity}\0{start}".encode("utf-8")
    ).hexdigest()

    query = {"_id": key}
    update = {
        "$inc": {"count": 1},
        "$setOnInsert": {
            "expires_at": datetime.fromtimestamp(end, tz=timezone.utc),
        },
    }

    collection = get_auth_rate_limits_collection()

    try:
        record = collection.find_one_and_update(
            query, update, upsert=True, return_document=ReturnDocument.AFTER,
        )
    except DuplicateKeyError:
        # Handle two requests creating the same rate-limit bucket.
        record = collection.find_one_and_update(
            query, update, upsert=False, return_document=ReturnDocument.AFTER,
        )

    # Fail closed if a bucket could not be read or incremented.
    if not record or not isinstance(record.get("count"), int):
        raise RuntimeError("Could not record authentication attempt.")

    return RateLimitResult(
        allowed=record["count"] <= limit,
        retry_after=max(1, end - now),
    )
