"""Unit tests for hashes, session access and auth service; no live DB writes."""

from datetime import timedelta
from unittest.mock import MagicMock, patch

import pytest

from app.core.security import (
    SESSION_IDLE_SECONDS,
    SESSION_TTL_SECONDS,
    digest_session_token,
    generate_session_token,
    hash_password,
    verify_password,
)
from app.database.collections import ensure_session_indexes
from app.database.models.user import build_user_document, get_utc_now
from app.database.repositories.session_repository import (
    SessionCredentials,
    create_session,
    get_active_session,
    revoke_session,
)
from app.schemas.auth_schema import LoginRequest, RegisterRequest
from app.services.auth_service import (
    InvalidCredentialsError,
    InvalidSessionError,
    get_session_user,
    login_user,
    logout_user,
    register_user,
)


PASSWORD = "offline-test-passphrase-2026"
EMAIL = "test.user@example.com"


@pytest.fixture(scope="module")
def password_hash():
    return hash_password(PASSWORD)


def registration():
    return RegisterRequest(full_name="Test User", email=EMAIL, password=PASSWORD)


def login():
    return LoginRequest(email=EMAIL, password=PASSWORD)


def user_document(password_hash):
    return build_user_document(registration(), password_hash)


def test_argon2id_correct_wrong_and_invalid_hash(password_hash):
    assert password_hash.startswith("$argon2id$")
    assert PASSWORD not in password_hash
    assert verify_password(PASSWORD, password_hash)
    assert not verify_password("wrong-password", password_hash)
    assert not verify_password(PASSWORD, "plain-text")
    assert not verify_password(PASSWORD, "$argon2id$broken")


def test_password_hashes_use_random_salts(password_hash):
    another = hash_password(PASSWORD)
    assert another != password_hash
    assert verify_password(PASSWORD, another)


@pytest.mark.parametrize("password", ["short7!", "x" * 129])
def test_password_hash_rejects_invalid_lengths(password):
    with pytest.raises(ValueError):
        hash_password(password)


def test_password_hash_accepts_eight_characters():
    password = "T3st!XyZ"
    hashed = hash_password(password)
    assert hashed.startswith("$argon2id$")
    assert verify_password(password, hashed)
    assert not verify_password("T3st!XyQ", hashed)


def test_session_tokens_are_unique_and_digestible():
    first, second = generate_session_token(), generate_session_token()
    assert len(first) == 43 and first != second
    assert len(digest_session_token(first)) == 64
    assert digest_session_token(first) != digest_session_token(second)
    assert digest_session_token(first) == digest_session_token(first)


@pytest.mark.parametrize("token", [None, "", "invalid", "!" * 43])
@patch("app.database.repositories.session_repository.get_auth_sessions_collection")
def test_invalid_token_rejected_before_database_access(mock_collection, token):
    assert digest_session_token(token) is None
    assert get_active_session(token) is None
    assert revoke_session(token) is False
    mock_collection.assert_not_called()


@patch("app.database.repositories.session_repository.get_auth_sessions_collection")
def test_session_stores_only_hash_and_deadline(mock_collection):
    credentials = create_session("test-user")
    record = mock_collection.return_value.insert_one.call_args.args[0]
    assert record["token_hash"] == digest_session_token(credentials.token)
    assert record["user_id"] == "test-user"
    assert credentials.token not in repr(record)
    assert credentials.token not in repr(credentials)
    assert record["expires_at"] == credentials.expires_at
    assert record["expires_at"] - record["created_at"] == timedelta(
        seconds=SESSION_TTL_SECONDS
    )


@patch("app.database.repositories.session_repository.get_auth_sessions_collection")
def test_lookup_enforces_absolute_and_idle_expiration(mock_collection):
    token = generate_session_token()
    mock_collection.return_value.find_one_and_update.return_value = None
    assert get_active_session(token) is None

    call = mock_collection.return_value.find_one_and_update.call_args
    query, update = call.args
    now = query["expires_at"]["$gt"]
    assert query["token_hash"] == digest_session_token(token)
    assert query["last_seen_at"]["$gt"] == now - timedelta(seconds=SESSION_IDLE_SECONDS)
    assert update == {"$max": {"last_seen_at": now}}
    assert call.kwargs["projection"] == {"_id": 0, "token_hash": 0}


@patch("app.database.repositories.session_repository.get_auth_sessions_collection")
def test_revocation_deletes_only_presented_session(mock_collection):
    token = generate_session_token()
    mock_collection.return_value.delete_one.return_value = MagicMock(deleted_count=1)
    assert revoke_session(token)
    mock_collection.return_value.delete_one.assert_called_once_with({
        "token_hash": digest_session_token(token)
    })


@patch("app.database.collections.get_auth_sessions_collection")
def test_session_index_definitions(mock_collection):
    ensure_session_indexes()
    calls = mock_collection.return_value.create_index.call_args_list
    assert len(calls) == 3
    assert calls[0].kwargs["unique"] is True
    assert calls[2].kwargs["expireAfterSeconds"] == 0
    assert calls[2].args[0][0][0] == "expires_at"


@patch("app.services.auth_service.create_user")
@patch("app.services.auth_service.hash_password")
def test_registration_returns_no_hash(mock_hash, mock_create, password_hash):
    mock_hash.return_value = password_hash
    mock_create.return_value = user_document(password_hash)
    user = register_user(registration())
    assert user.email == EMAIL
    assert "password_hash" not in user.model_dump()
    mock_hash.assert_called_once_with(PASSWORD)
    assert mock_create.call_args.args[1] == password_hash


@patch("app.services.auth_service.create_session")
@patch("app.services.auth_service.get_user_by_id")
@patch("app.services.auth_service.mark_user_login")
@patch("app.services.auth_service.get_user_by_email")
def test_valid_login_issues_fresh_session(
    mock_email, mock_mark, mock_id, mock_session, password_hash
):
    document = user_document(password_hash)
    mock_email.return_value = document
    mock_id.return_value = document
    mock_mark.return_value = True
    credentials = SessionCredentials(
        token=generate_session_token(),
        expires_at=get_utc_now() + timedelta(seconds=SESSION_TTL_SECONDS),
    )
    mock_session.return_value = credentials
    result = login_user(login())
    assert result.user.user_id == document["user_id"]
    assert result.credentials == credentials
    assert result.credentials.token not in repr(result)
    mock_session.assert_called_once_with(document["user_id"])


@patch("app.services.auth_service.create_session")
@patch("app.services.auth_service.get_user_by_email")
@patch("app.services.auth_service.get_dummy_password_hash")
def test_unknown_account_has_same_error_and_no_session(
    mock_dummy, mock_email, mock_session, password_hash
):
    mock_email.return_value = None
    mock_dummy.return_value = password_hash
    with pytest.raises(InvalidCredentialsError, match="Invalid email or password"):
        login_user(login())
    mock_dummy.assert_called_once()
    mock_session.assert_not_called()


@patch("app.services.auth_service.create_session")
@patch("app.services.auth_service.get_user_by_email")
def test_inactive_user_cannot_login(mock_email, mock_session, password_hash):
    document = user_document(password_hash)
    document["is_active"] = False
    mock_email.return_value = document
    with pytest.raises(InvalidCredentialsError):
        login_user(login())
    mock_session.assert_not_called()


@patch("app.services.auth_service.get_user_by_id")
@patch("app.services.auth_service.get_active_session")
def test_session_user_comes_from_verified_session(mock_active, mock_id, password_hash):
    document = user_document(password_hash)
    mock_active.return_value = {"user_id": document["user_id"]}
    mock_id.return_value = document
    user = get_session_user(generate_session_token())
    assert user.user_id == document["user_id"]
    assert "password_hash" not in user.model_dump()
    mock_id.assert_called_once_with(document["user_id"])


@patch("app.services.auth_service.get_user_by_id")
@patch("app.services.auth_service.get_active_session")
def test_expired_or_revoked_session_denied(mock_active, mock_id):
    mock_active.return_value = None
    with pytest.raises(InvalidSessionError):
        get_session_user(generate_session_token())
    mock_id.assert_not_called()


@patch("app.services.auth_service.get_user_by_id")
@patch("app.services.auth_service.get_active_session")
def test_session_for_inactive_account_denied(mock_active, mock_id, password_hash):
    document = user_document(password_hash)
    document["is_active"] = False
    mock_active.return_value = {"user_id": document["user_id"]}
    mock_id.return_value = document
    with pytest.raises(InvalidSessionError):
        get_session_user(generate_session_token())


@patch("app.services.auth_service.revoke_session")
def test_logout_revokes_only_current_token(mock_revoke):
    token = generate_session_token()
    logout_user(token)
    mock_revoke.assert_called_once_with(token)


@patch("app.services.auth_service.create_session")
@patch("app.services.auth_service.get_user_by_email")
def test_wrong_password_cannot_issue_session(mock_email, mock_session, password_hash):
    mock_email.return_value = user_document(password_hash)
    with pytest.raises(InvalidCredentialsError):
        login_user(LoginRequest(email=EMAIL, password="incorrect-password"))
    mock_session.assert_not_called()
