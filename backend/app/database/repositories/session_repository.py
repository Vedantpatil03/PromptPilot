"""MongoDB-backed, revocable authentication sessions."""

from dataclasses import dataclass, field
from datetime import datetime, timedelta

from pymongo import ReturnDocument

from app.core.security import (
    SESSION_IDLE_SECONDS,
    SESSION_TTL_SECONDS,
    digest_session_token,
    generate_session_token,
)
from app.database.collections import get_auth_sessions_collection
from app.database.models.user import get_utc_now


@dataclass(frozen=True)
class SessionCredentials:
    # The raw credential is only for the trusted HTTP cookie layer.
    token: str = field(repr=False)
    expires_at: datetime


def create_session(user_id: str, *, credential_epoch: str | None = None) -> SessionCredentials:
    """Create a session for a server-verified identity."""
    if not isinstance(user_id, str) or not user_id:
        raise ValueError("A valid user identifier is required.")

    if credential_epoch is not None and (
        not isinstance(credential_epoch, str) or not credential_epoch
    ):
        raise ValueError("Invalid credential epoch.")

    token = generate_session_token()
    token_hash = digest_session_token(token)

    if token_hash is None:
        raise RuntimeError("Could not generate a valid session credential.")

    now = get_utc_now()
    expires_at = now + timedelta(seconds=SESSION_TTL_SECONDS)

    record = {
        "token_hash": token_hash,
        "user_id": user_id,
        "created_at": now,
        "last_seen_at": now,
        "expires_at": expires_at,
    }
    if credential_epoch is not None:
        record["credential_epoch"] = credential_epoch
    get_auth_sessions_collection().insert_one(record)

    return SessionCredentials(token=token, expires_at=expires_at)


def get_active_session(token: str | None) -> dict | None:
    """Reject expired or idle sessions, even before MongoDB TTL cleanup."""
    token_hash = digest_session_token(token)

    if token_hash is None:
        return None

    now = get_utc_now()
    idle_cutoff = now - timedelta(seconds=SESSION_IDLE_SECONDS)

    return get_auth_sessions_collection().find_one_and_update(
        {
            "token_hash": token_hash,
            "expires_at": {"$gt": now},
            "last_seen_at": {"$gt": idle_cutoff},
        },
        {"$max": {"last_seen_at": now}},
        projection={"_id": 0, "token_hash": 0},
        return_document=ReturnDocument.AFTER,
    )


def revoke_session(token: str | None) -> bool:
    """Delete one session; a revoked credential cannot be used again."""
    token_hash = digest_session_token(token)

    if token_hash is None:
        return False

    result = get_auth_sessions_collection().delete_one({
        "token_hash": token_hash,
    })

    return result.deleted_count == 1
