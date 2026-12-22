"""Consume an email proof and insert a new verified user, never modify a user."""

from app.core.registration_policy import get_registration_mode
from app.core.email_config import load_email_settings
from app.core.otp_security import load_otp_key
from app.database.repositories.otp_repository import ensure_otp_indexes


class InvalidRegistrationCodeError(ValueError):
    """The submitted verification proof cannot be consumed."""


def initialize_verified_registration() -> None:
    """Run during startup, but only when verified registration is enabled."""
    if get_registration_mode() != "verified":
        return
    load_otp_key()
    load_email_settings()
    ensure_otp_indexes()


def _insert_verified_user(payload) -> None:
    # Imported lazily so the mode and verification ordering can be tested
    # separately from the database and password hashing dependencies.
    from pymongo.errors import DuplicateKeyError
    from app.core.security import hash_password
    from app.database.collections import get_users_collection
    from app.database.models.user import build_user_document

    password_hash = hash_password(payload.password.get_secret_value())
    document = build_user_document(payload, password_hash)
    document["email_verified"] = True
    document["registration_method"] = "email_otp"

    try:
        # No update/upsert, no password replacement, no account takeover.
        get_users_collection().insert_one(document)
    except DuplicateKeyError:
        # The existing unique indexes remain authoritative, including when
        # two requests race. The caller returns the same generic message.
        return


def complete_verified_registration(payload, otp_service, *, insert_user=None) -> None:
    """Internal workflow: the same email proof is bound to the inserted user.

    Verification and insertion are two operations, not a multi-document
    transaction. If insertion fails, the code remains consumed; retry with
    a new challenge. Never issue a session here.
    """
    if not otp_service.verify_and_consume(
        payload.email, payload.challenge_id, payload.code.get_secret_value(),
    ):
        raise InvalidRegistrationCodeError("Verification code is invalid or expired.")

    if insert_user is None:
        insert_user = _insert_verified_user
    insert_user(payload)
