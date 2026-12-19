"""Password hashing and opaque authentication session credentials."""

from functools import lru_cache
import hashlib
import re
import secrets

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError
from argon2.low_level import Type

from app.schemas.auth_schema import MIN_PASSWORD_LENGTH, MAX_PASSWORD_LENGTH


# Tune the work factor for the deployment environment before public use.
_PASSWORD_HASHER = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=1,
    hash_len=32,
    salt_len=16,
    type=Type.ID,
)

SESSION_TTL_SECONDS = 8 * 60 * 60
SESSION_IDLE_SECONDS = 30 * 60

# token_urlsafe(32) produces 43 URL-safe characters.
_SESSION_TOKEN_PATTERN = re.compile(r"[A-Za-z0-9_-]{43}")


def hash_password(password: str) -> str:
    """Generate a salted Argon2id hash; never trim the submitted password."""
    if (
        not isinstance(password, str)
        or not MIN_PASSWORD_LENGTH <= len(password) <= MAX_PASSWORD_LENGTH
    ):
        raise ValueError("Password length is invalid.")

    try:
        return _PASSWORD_HASHER.hash(password)

    except UnicodeError:
        raise ValueError("Password contains invalid Unicode.") from None


def verify_password(password: str, password_hash: str) -> bool:
    """Return False for an incorrect password or an invalid stored hash."""
    if (
        not isinstance(password, str)
        or not 1 <= len(password) <= MAX_PASSWORD_LENGTH
        or not isinstance(password_hash, str)
        or not password_hash.startswith("$argon2id$")
    ):
        return False

    try:
        return _PASSWORD_HASHER.verify(password_hash, password)

    except (VerificationError, InvalidHashError, UnicodeError):
        return False


@lru_cache(maxsize=1)
def get_dummy_password_hash() -> str:
    """Perform a password verification even for an unknown account."""
    return hash_password(secrets.token_urlsafe(32))


def generate_session_token() -> str:
    """Create an unpredictable, 256-bit random bearer credential."""
    return secrets.token_urlsafe(32)


def digest_session_token(token: str | None) -> str | None:
    """Hash a valid opaque token for MongoDB storage and lookup."""
    if not isinstance(token, str) or not _SESSION_TOKEN_PATTERN.fullmatch(token):
        return None

    return hashlib.sha256(token.encode("ascii")).hexdigest()
