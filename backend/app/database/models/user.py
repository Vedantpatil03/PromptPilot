"""MongoDB user persistence model."""

from datetime import datetime, timezone
from uuid import uuid4

from app.schemas.auth_schema import RegisterRequest, UserResponse


def get_utc_now() -> datetime:
    return datetime.now(timezone.utc)


def build_user_document(
    registration: RegisterRequest,
    password_hash: str,
) -> dict:
    """Build a record from validated registration and a trusted hash.

    Password hashing and verification are performed in app.core.security.
    This prefix check is a guard against accidentally storing plaintext,
    not a substitute for generating the hash with the security helper.
    """
    if not isinstance(registration, RegisterRequest):
        raise TypeError("Expected a validated registration request.")

    if (
        not isinstance(password_hash, str)
        or not password_hash.startswith("$argon2id$")
        or len(password_hash) <= len("$argon2id$")
    ):
        raise ValueError("Expected an Argon2id password hash.")

    now = get_utc_now()

    return {
        "user_id": str(uuid4()),
        "full_name": registration.full_name,
        "email": registration.email,
        "password_hash": password_hash,
        "role": "user",
        "is_active": True,
        "email_verified": False,
        "created_at": now,
        "updated_at": now,
        "last_login": None,
    }


def as_utc(value: datetime) -> datetime:
    """PyMongo may return naive datetimes that represent UTC."""
    if not isinstance(value, datetime):
        raise TypeError("Expected a datetime.")

    if value.tzinfo is None or value.utcoffset() is None:
        value = value.replace(tzinfo=timezone.utc)

    return value.astimezone(timezone.utc)


def serialize_user_document(document: dict) -> UserResponse:
    """Select only public fields instead of serializing a raw record."""
    return UserResponse(
        user_id=document["user_id"],
        full_name=document["full_name"],
        email=document["email"],
        role=document["role"],
        is_active=document["is_active"],
        email_verified=document["email_verified"],
        created_at=as_utc(document["created_at"]),
        updated_at=as_utc(document["updated_at"]),
        last_login=(
            as_utc(document["last_login"])
            if document.get("last_login") is not None
            else None
        ),
    )
