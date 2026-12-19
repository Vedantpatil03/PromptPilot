"""Reusable authentication and browser-origin authorization dependencies."""

from fastapi import HTTPException, Request
from pymongo.errors import PyMongoError

from app.core.auth_config import get_auth_settings, is_loopback_host
from app.schemas.auth_schema import UserResponse
from app.services.auth_service import InvalidSessionError, get_session_user


def require_safe_auth_transport(request: Request) -> None:
    settings = get_auth_settings()

    if (
        not settings.cookie_secure
        and not is_loopback_host(request.url.hostname)
    ):
        raise HTTPException(
            status_code=403,
            detail="Development authentication is restricted to localhost.",
        )

    if (
        settings.cookie_secure
        and not is_loopback_host(request.url.hostname)
        and request.url.scheme != "https"
    ):
        raise HTTPException(status_code=403, detail="HTTPS is required.")


def require_trusted_origin(request: Request) -> None:
    """Use on every browser-originating state-changing protected endpoint."""
    require_safe_auth_transport(request)
    settings = get_auth_settings()
    origins = request.headers.getlist("origin")

    if len(origins) != 1 or origins[0] not in settings.allowed_origins:
        raise HTTPException(status_code=403, detail="Untrusted request origin.")


def get_presented_session_token(request: Request) -> str | None:
    return request.cookies.get(get_auth_settings().cookie_name)


def get_current_user(request: Request) -> UserResponse:
    """Derive account identity exclusively from a verified session cookie."""
    require_safe_auth_transport(request)

    try:
        return get_session_user(get_presented_session_token(request))

    except InvalidSessionError:
        raise HTTPException(
            status_code=401,
            detail="Authentication required.",
            headers={"Cache-Control": "no-store"},
        ) from None

    except PyMongoError:
        raise HTTPException(
            status_code=503,
            detail="Authentication service temporarily unavailable.",
            headers={"Cache-Control": "no-store"},
        ) from None
