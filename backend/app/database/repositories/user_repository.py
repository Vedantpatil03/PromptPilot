"""MongoDB user repository (internal backend access only)."""

from pymongo.errors import DuplicateKeyError

from app.database.collections import get_users_collection
from app.database.models.user import build_user_document, get_utc_now
from app.schemas.auth_schema import RegisterRequest, normalize_login_email


class DuplicateUserError(Exception):
    """A unique user identifier or email has already been registered."""


def create_user(
    registration: RegisterRequest,
    password_hash: str,
) -> dict:
    """Persist a validated account with a precomputed password hash.

    The unique database indexes must be initialized before registration.
    The returned internal record must never be returned as an API response.
    """
    document = build_user_document(registration, password_hash)

    try:
        get_users_collection().insert_one(document.copy())

    except DuplicateKeyError:
        # Do not log or return database error details.
        raise DuplicateUserError("Unable to create account.") from None

    return document


def get_user_by_email(email: str) -> dict | None:
    """Internal lookup for login and credential verification."""
    return get_users_collection().find_one(
        {"email": normalize_login_email(email)},
        {"_id": 0},
    )


def get_user_by_id(user_id: str) -> dict | None:
    """Internal lookup using the identity from a verified session."""
    if not isinstance(user_id, str) or not user_id:
        return None

    return get_users_collection().find_one(
        {"user_id": user_id},
        {"_id": 0},
    )


def mark_user_login(user_id: str) -> bool:
    """Record a successful login only if the account remains active."""
    now = get_utc_now()

    result = get_users_collection().update_one(
        {"user_id": user_id, "is_active": True},
        {"$set": {"last_login": now, "updated_at": now}},
    )

    return result.matched_count == 1
