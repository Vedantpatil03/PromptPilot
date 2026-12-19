"""MongoDB collection names and user index initialization."""

from pymongo import ASCENDING


USERS_COLLECTION_NAME = "users"


def get_users_collection():
    """Import the existing database connection only when needed."""
    from app.database.connection import database

    return database[USERS_COLLECTION_NAME]


def ensure_user_indexes() -> None:
    """Run before accepting account registrations.

    This is idempotent when the existing index definitions match.
    Fail rather than dropping or changing conflicting existing indexes.
    """
    users = get_users_collection()

    users.create_index(
        [("user_id", ASCENDING)],
        name="unique_user_id",
        unique=True,
    )

    users.create_index(
        [("email", ASCENDING)],
        name="unique_user_email",
        unique=True,
    )


AUTH_SESSIONS_COLLECTION_NAME = "auth_sessions"


def get_auth_sessions_collection():
    """Import the existing MongoDB connection only when needed."""
    from app.database.connection import database

    return database[AUTH_SESSIONS_COLLECTION_NAME]


def ensure_session_indexes() -> None:
    """Initialize indexes before issuing authentication sessions."""
    sessions = get_auth_sessions_collection()

    sessions.create_index(
        [("token_hash", ASCENDING)],
        name="unique_session_token_hash",
        unique=True,
    )

    sessions.create_index(
        [("user_id", ASCENDING)],
        name="session_user_id",
    )

    sessions.create_index(
        [("expires_at", ASCENDING)],
        name="session_expiration_ttl",
        expireAfterSeconds=0,
    )


def ensure_auth_indexes() -> None:
    """Create user and session indexes without replacing other indexes."""
    ensure_user_indexes()
    ensure_session_indexes()
    ensure_auth_rate_limit_indexes()


AUTH_RATE_LIMITS_COLLECTION_NAME = "auth_rate_limits"


def get_auth_rate_limits_collection():
    from app.database.connection import database
    return database[AUTH_RATE_LIMITS_COLLECTION_NAME]


def ensure_auth_rate_limit_indexes() -> None:
    get_auth_rate_limits_collection().create_index(
        [("expires_at", ASCENDING)],
        name="auth_rate_limit_expiration_ttl",
        expireAfterSeconds=0,
    )
