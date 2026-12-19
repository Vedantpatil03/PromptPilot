"""Mocked FastAPI auth-route tests; no live database operations."""

from datetime import timedelta
from unittest.mock import patch

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pymongo.errors import PyMongoError

from app.api.v1.endpoints import auth
from app.core.auth_config import get_auth_settings
from app.core.security import SESSION_TTL_SECONDS, generate_session_token
from app.database.models.user import build_user_document, get_utc_now, serialize_user_document
from app.database.repositories.auth_rate_limit_repository import RateLimitResult, consume_rate_limit
from app.database.repositories.user_repository import DuplicateUserError
from app.database.repositories.session_repository import SessionCredentials
from app.schemas.auth_schema import RegisterRequest
from app.services.auth_service import (
    AuthenticatedSession,
    InvalidCredentialsError,
    InvalidSessionError,
)

PREFIX = "/api/v1/auth"
ORIGIN = {"Origin": "http://localhost:5173"}
PASSWORD = "test-only-password-2026"
REGISTER = {"full_name": "Test User", "email": "test.user@example.com", "password": PASSWORD}
LOGIN = {"email": REGISTER["email"], "password": PASSWORD}


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("AUTH_COOKIE_SECURE", "false")
    monkeypatch.setenv("AUTH_REGISTRATION_ENABLED", "true")
    monkeypatch.setenv("AUTH_ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:8000")
    get_auth_settings.cache_clear()

    app = FastAPI()
    app.include_router(auth.router, prefix="/api/v1")

    with patch("app.api.v1.endpoints.auth.enforce_auth_rate_limit"):
        with TestClient(app, base_url="http://localhost:8000") as http:
            yield http

    get_auth_settings.cache_clear()


def safe_user():
    # Synthetic marker; never used as an actual stored password hash.
    document = build_user_document(RegisterRequest(**REGISTER), "$argon2id$test-only")
    return serialize_user_document(document)


def test_registration_and_duplicate_return_same_message(client):
    with patch("app.api.v1.endpoints.auth.register_user") as register:
        register.return_value = safe_user()
        first = client.post(PREFIX + "/register", json=REGISTER, headers=ORIGIN)
        register.side_effect = DuplicateUserError()
        duplicate = client.post(PREFIX + "/register", json=REGISTER, headers=ORIGIN)

    assert first.status_code == duplicate.status_code == 200
    assert first.json() == duplicate.json()
    assert first.headers["cache-control"] == "no-store"
    assert "set-cookie" not in first.headers


@pytest.mark.parametrize("origin", [{}, {"Origin":"https://untrusted.example"}, {"Origin":"null"}])
def test_registration_rejects_untrusted_origin(client, origin):
    with patch("app.api.v1.endpoints.auth.register_user") as register:
        response = client.post(PREFIX + "/register", json=REGISTER, headers=origin)
    assert response.status_code == 403
    register.assert_not_called()


def test_registration_accepts_eight_character_password(client):
    password = "T3st!XyZ"
    with patch("app.api.v1.endpoints.auth.register_user", return_value=safe_user()) as register:
        response = client.post(
            PREFIX + "/register",
            json={**REGISTER, "password": password},
            headers=ORIGIN,
        )

    assert response.status_code == 200
    register.assert_called_once()
    assert password not in response.text


def test_invalid_body_never_echoes_password(client):
    secret = "private"
    response = client.post(
        PREFIX + "/register",
        json={**REGISTER, "password": secret},
        headers=ORIGIN,
    )
    assert response.status_code == 422
    assert secret not in response.text
    assert response.headers["cache-control"] == "no-store"


def test_login_cookie_is_httponly_and_credential_not_in_body(client):
    token = generate_session_token()
    authenticated = AuthenticatedSession(
        safe_user(),
        SessionCredentials(token, get_utc_now() + timedelta(seconds=SESSION_TTL_SECONDS)),
    )
    with patch("app.api.v1.endpoints.auth.login_user", return_value=authenticated):
        response = client.post(PREFIX + "/login", json=LOGIN, headers=ORIGIN)

    cookie = response.headers["set-cookie"]
    assert response.status_code == 200
    assert "HttpOnly" in cookie
    assert "SameSite=strict" in cookie
    assert "Path=/" in cookie
    assert "Max-Age=28800" in cookie
    assert token not in response.text
    assert "password_hash" not in response.text


def test_invalid_login_is_generic(client):
    with patch(
        "app.api.v1.endpoints.auth.login_user",
        side_effect=InvalidCredentialsError(),
    ):
        response = client.post(PREFIX + "/login", json=LOGIN, headers=ORIGIN)
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password."
    assert "set-cookie" not in response.headers


def test_me_requires_verified_session(client):
    with patch(
        "app.api.v1.dependencies.get_session_user",
        side_effect=InvalidSessionError(),
    ) as resolve:
        response = client.get(PREFIX + "/me")
    assert response.status_code == 401
    resolve.assert_called_once_with(None)


def test_me_resolves_cookie_identity(client):
    token = generate_session_token()
    client.cookies.set("promptpilot_session", token)
    user = safe_user()
    with patch("app.api.v1.dependencies.get_session_user", return_value=user) as resolve:
        response = client.get(PREFIX + "/me")
    assert response.status_code == 200
    assert response.json()["user_id"] == user.user_id
    resolve.assert_called_once_with(token)


def test_logout_revokes_session_and_deletes_cookie(client):
    token = generate_session_token()
    client.cookies.set("promptpilot_session", token)
    with patch("app.api.v1.endpoints.auth.logout_user") as logout:
        response = client.post(PREFIX + "/logout", headers=ORIGIN)
    assert response.status_code == 200
    assert "Max-Age=0" in response.headers["set-cookie"]
    logout.assert_called_once_with(token)


def test_logout_rejects_missing_origin(client):
    with patch("app.api.v1.endpoints.auth.logout_user") as logout:
        response = client.post(PREFIX + "/logout")
    assert response.status_code == 403
    logout.assert_not_called()


def test_database_failure_returns_safe_503(client):
    with patch(
        "app.api.v1.endpoints.auth.login_user",
        side_effect=PyMongoError("private database details"),
    ):
        response = client.post(PREFIX + "/login", json=LOGIN, headers=ORIGIN)
    assert response.status_code == 503
    assert "private database details" not in response.text


def test_registration_disabled_by_configuration(client, monkeypatch):
    monkeypatch.setenv("AUTH_REGISTRATION_ENABLED", "false")
    get_auth_settings.cache_clear()
    response = client.post(PREFIX + "/register", json=REGISTER, headers=ORIGIN)
    assert response.status_code == 403


@patch("app.database.repositories.auth_rate_limit_repository.get_auth_rate_limits_collection")
def test_rate_limit_uses_atomic_counter_and_digest(mock_collection):
    mock_collection.return_value.find_one_and_update.return_value = {"count": 11}
    result = consume_rate_limit("login-email", REGISTER["email"], 10, 60)
    call = mock_collection.return_value.find_one_and_update.call_args
    query, update = call.args
    assert not result.allowed
    assert 1 <= result.retry_after <= 60
    assert len(query["_id"]) == 64
    assert REGISTER["email"] not in repr(call)
    assert update["$inc"] == {"count": 1}
    assert call.kwargs["upsert"] is True


def test_rate_limit_returns_positive_retry_after():
    from starlette.requests import Request
    from fastapi import HTTPException
    request = Request({"type": "http", "headers": [], "client": ("127.0.0.1", 12345)})

    with patch(
        "app.api.v1.endpoints.auth.consume_rate_limit",
        return_value=RateLimitResult(False, 42),
    ):
        with pytest.raises(HTTPException) as error:
            auth.enforce_auth_rate_limit(request, REGISTER["email"], "login")

    assert error.value.status_code == 429
    assert error.value.headers["Retry-After"] == "42"


def test_public_insecure_origins_rejected(monkeypatch):
    monkeypatch.setenv("AUTH_COOKIE_SECURE", "false")
    monkeypatch.setenv("AUTH_ALLOWED_ORIGINS", "https://example.com")
    monkeypatch.setenv("AUTH_REGISTRATION_ENABLED", "false")
    get_auth_settings.cache_clear()
    try:
        with pytest.raises(ValueError):
            get_auth_settings()
    finally:
        get_auth_settings.cache_clear()


def test_secure_cookie_configuration(monkeypatch):
    monkeypatch.setenv("AUTH_COOKIE_SECURE", "true")
    monkeypatch.setenv("AUTH_REGISTRATION_ENABLED", "false")
    monkeypatch.setenv("AUTH_ALLOWED_ORIGINS", "https://app.example.com")
    get_auth_settings.cache_clear()

    token = generate_session_token()
    authenticated = AuthenticatedSession(
        safe_user(),
        SessionCredentials(token, get_utc_now() + timedelta(seconds=SESSION_TTL_SECONDS)),
    )
    app = FastAPI()
    app.include_router(auth.router, prefix="/api/v1")

    try:
        with patch("app.api.v1.endpoints.auth.enforce_auth_rate_limit"):
            with patch("app.api.v1.endpoints.auth.login_user", return_value=authenticated):
                with TestClient(app, base_url="https://api.example.com") as secure_client:
                    response = secure_client.post(
                        PREFIX + "/login",
                        json=LOGIN,
                        headers={"Origin": "https://app.example.com"},
                    )
        assert response.status_code == 200
        cookie = response.headers["set-cookie"]
        assert cookie.startswith("__Host-promptpilot_session=")
        assert "Secure" in cookie
        assert "HttpOnly" in cookie
        assert "Path=/" in cookie
        assert "Domain=" not in cookie
    finally:
        get_auth_settings.cache_clear()


def test_login_rejects_missing_origin(client):
    with patch("app.api.v1.endpoints.auth.login_user") as login:
        response = client.post(PREFIX + "/login", json=LOGIN)
    assert response.status_code == 403
    login.assert_not_called()
