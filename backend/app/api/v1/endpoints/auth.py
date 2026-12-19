"""Cookie-based registration, login, logout and current-user endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from fastapi.routing import APIRoute
from pymongo.errors import PyMongoError

from app.api.v1.dependencies import (
    get_current_user,
    get_presented_session_token,
    require_trusted_origin,
)
from app.core.auth_config import get_auth_settings
from app.core.security import SESSION_TTL_SECONDS
from app.database.repositories.auth_rate_limit_repository import consume_rate_limit
from app.database.repositories.user_repository import DuplicateUserError
from app.schemas.auth_schema import (
    AuthResponse,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    UserResponse,
)
from app.services.auth_service import (
    InvalidCredentialsError,
    login_user,
    logout_user,
    register_user,
)


class PrivateAuthRoute(APIRoute):
    """Suppress secret-bearing validation details and cacheable auth responses."""

    def get_route_handler(self):
        handler = super().get_route_handler()

        async def private_handler(request: Request):
            try:
                response = await handler(request)

            except RequestValidationError:
                response = JSONResponse(
                    {"detail": "Invalid authentication request."},
                    status_code=422,
                )

            except HTTPException as error:
                response = JSONResponse(
                    {"detail": error.detail},
                    status_code=error.status_code,
                    headers=error.headers,
                )

            except PyMongoError:
                response = JSONResponse(
                    {"detail": "Authentication service temporarily unavailable."},
                    status_code=503,
                )

            response.headers["Cache-Control"] = "no-store"
            return response

        return private_handler


router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
    route_class=PrivateAuthRoute,
)


def enforce_auth_rate_limit(request: Request, email: str, operation: str) -> None:
    # Only configure forwarded client addresses at a trusted reverse proxy.
    # Never trust a raw X-Forwarded-For header supplied by the client.
    client_ip = request.client.host if request.client else "unknown"

    if operation == "register":
        rules = (
            ("register-ip", client_ip, 5, 600),
            ("register-email", email, 3, 600),
        )
    else:
        rules = (
            ("login-ip", client_ip, 10, 60),
            ("login-email", email, 20, 600),
        )

    for scope, identity, limit, window in rules:
        result = consume_rate_limit(scope, identity, limit, window)

        if not result.allowed:
            raise HTTPException(
                status_code=429,
                detail="Too many authentication attempts. Try again later.",
                headers={"Retry-After": str(result.retry_after)},
            )


@router.post(
    "/register",
    response_model=MessageResponse,
    dependencies=[Depends(require_trusted_origin)],
)
def register(payload: RegisterRequest, request: Request):
    settings = get_auth_settings()

    if not settings.registration_enabled:
        raise HTTPException(status_code=403, detail="Registration is unavailable.")

    enforce_auth_rate_limit(request, payload.email, "register")

    try:
        register_user(payload)

    except DuplicateUserError:
        # Same response for a new or existing address to reduce enumeration.
        pass

    except ValueError:
        raise HTTPException(
            status_code=422, detail="Invalid authentication request."
        ) from None

    return MessageResponse(
        message="Registration request processed. Sign in to continue."
    )


@router.post(
    "/login",
    response_model=AuthResponse,
    dependencies=[Depends(require_trusted_origin)],
)
def login(payload: LoginRequest, request: Request, response: Response):
    enforce_auth_rate_limit(request, payload.email, "login")

    try:
        authenticated = login_user(payload)
    except InvalidCredentialsError:
        raise HTTPException(
            status_code=401, detail="Invalid email or password."
        ) from None

    prior = get_presented_session_token(request)

    if prior:
        logout_user(prior)

    settings = get_auth_settings()
    response.set_cookie(
        key=settings.cookie_name,
        value=authenticated.credentials.token,
        max_age=SESSION_TTL_SECONDS,
        path="/",
        secure=settings.cookie_secure,
        httponly=True,
        samesite="strict",
    )

    # The raw session credential appears only in the Set-Cookie header.
    return AuthResponse(user=authenticated.user)


@router.get("/me", response_model=UserResponse)
def me(current_user: UserResponse = Depends(get_current_user)):
    return current_user


@router.post(
    "/logout",
    response_model=MessageResponse,
    dependencies=[Depends(require_trusted_origin)],
)
def logout(request: Request, response: Response):
    logout_user(get_presented_session_token(request))
    settings = get_auth_settings()

    response.delete_cookie(
        key=settings.cookie_name,
        path="/",
        secure=settings.cookie_secure,
        httponly=True,
        samesite="strict",
    )

    return MessageResponse(message="Logged out successfully.")
