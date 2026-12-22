"""Registration, credential verification and session lifecycle service."""

from dataclasses import dataclass, field

from app.core.security import (
    get_dummy_password_hash,
    hash_password,
    verify_password,
)
from app.database.models.user import serialize_user_document
from app.database.repositories.session_repository import (
    SessionCredentials,
    create_session,
    get_active_session,
    revoke_session,
)
from app.database.repositories.user_repository import (
    create_user,
    get_user_by_email,
    get_user_by_id,
    mark_user_login,
)
from app.schemas.auth_schema import LoginRequest, RegisterRequest, UserResponse


class InvalidCredentialsError(Exception):
    """The email or password was incorrect, or the account is inactive."""


class InvalidSessionError(Exception):
    """The session is absent, expired, revoked, or no longer authorized."""


@dataclass(frozen=True)
class AuthenticatedSession:
    user: UserResponse
    credentials: SessionCredentials = field(repr=False)


def register_user(request: RegisterRequest) -> UserResponse:
    """Store a hashed password and return only public account fields."""
    password_hash = hash_password(request.password.get_secret_value())
    document = create_user(request, password_hash)
    # Registration does not issue a session implicitly.
    return serialize_user_document(document)


def login_user(request: LoginRequest) -> AuthenticatedSession:
    """Verify credentials and create a fresh server-side session."""
    user = get_user_by_email(request.email)

    stored_hash = user.get("password_hash") if user is not None else None

    if not isinstance(stored_hash, str) or not stored_hash.startswith("$argon2id$"):
        stored_hash = get_dummy_password_hash()

    verified = verify_password(request.password.get_secret_value(), stored_hash)

    if user is None or not verified or user.get("is_active") is not True:
        raise InvalidCredentialsError("Invalid email or password.")

    # A record with no usable stored hash must not be authenticated even if
    # the dummy verification were ever to return True.
    actual_hash = user.get("password_hash")
    if not isinstance(actual_hash, str) or not actual_hash.startswith("$argon2id$"):
        raise InvalidCredentialsError("Invalid email or password.")

    user_id = user["user_id"]

    if not mark_user_login(user_id):
        raise InvalidCredentialsError("Invalid email or password.")

    current = get_user_by_id(user_id)
    if current is None or current.get("is_active") is not True:
        raise InvalidCredentialsError("Invalid email or password.")

    # Refuse concurrent credential changes rather than minting a session
    # using the password that was verified against an outdated account.
    if current.get("password_hash") != actual_hash:
        raise InvalidCredentialsError("Invalid email or password.")

    epoch = current.get("credential_epoch")
    if epoch is not None and (not isinstance(epoch, str) or not epoch):
        raise InvalidCredentialsError("Invalid email or password.")
    if epoch != user.get("credential_epoch"):
        raise InvalidCredentialsError("Invalid email or password.")

    public_user = serialize_user_document(current)
    # A reset can occur after the last user lookup but before session insertion.
    # Bind the session to the credential epoch that was actually verified.
    credentials = (
        create_session(user_id) if epoch is None
        else create_session(user_id, credential_epoch=epoch)
    )

    return AuthenticatedSession(user=public_user, credentials=credentials)


def get_session_user(token: str | None) -> UserResponse:
    """Resolve the current user from an active server-issued session."""
    session = get_active_session(token)

    if session is None:
        raise InvalidSessionError("Authentication required.")

    user = get_user_by_id(session.get("user_id"))

    if user is None or user.get("is_active") is not True:
        raise InvalidSessionError("Authentication required.")

    epoch = user.get("credential_epoch")
    if epoch is not None and (not isinstance(epoch, str) or not epoch):
        raise InvalidSessionError("Authentication required.")
    if session.get("credential_epoch") != epoch:
        raise InvalidSessionError("Authentication required.")

    return serialize_user_document(user)


def logout_user(token: str | None) -> None:
    """Revoke the presented session; repeat logout is harmless."""
    revoke_session(token)
