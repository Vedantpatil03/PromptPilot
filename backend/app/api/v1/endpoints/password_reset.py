"""Public, same-origin password recovery. No automatic login."""

from fastapi import APIRouter, Depends, HTTPException
from pymongo.errors import PyMongoError

from app.api.v1.dependencies import require_safe_auth_transport, require_trusted_origin
from app.api.v1.endpoints.auth import PrivateAuthRoute
from app.core.password_reset_config import password_reset_enabled, password_reset_rate_rules
from app.core.email_config import EmailConfigurationError
from app.core.otp_security import OtpConfigurationError
from app.database.repositories.auth_rate_limit_repository import consume_rate_limit
from app.database.repositories.otp_repository import OtpCooldownError
from app.schemas.auth_schema import EmailRequest, MessageResponse
from app.schemas.password_reset_schema import PasswordResetRequest, PasswordResetStatus
from app.schemas.verified_registration_schema import RegistrationChallengeResponse
from app.services.otp_service import OtpDeliveryError
from app.services.password_reset_service import (
    build_password_reset_otp_service, complete_password_reset, InvalidPasswordResetCode,
)

router = APIRouter(
    prefix="/auth/password-reset", tags=["Password recovery"], route_class=PrivateAuthRoute,
)


def require_enabled():
    if not password_reset_enabled():
        raise HTTPException(status_code=403, detail="Password recovery is unavailable.")


def enforce_reset_limits(email, action):
    for scope, identity, limit, seconds in password_reset_rate_rules(email, action):
        try:
            result = consume_rate_limit(scope, identity, limit, seconds)
        except (PyMongoError, RuntimeError):
            raise HTTPException(status_code=503, detail="Password recovery is temporarily unavailable.") from None
        if not result.allowed:
            raise HTTPException(
                status_code=429, detail="Too many recovery requests. Try again later.",
                headers={"Retry-After": str(result.retry_after)},
            )


@router.get("/status", response_model=PasswordResetStatus,
            dependencies=[Depends(require_safe_auth_transport)])
def status():
    return PasswordResetStatus(enabled=password_reset_enabled())


@router.post("/start", response_model=RegistrationChallengeResponse,
             dependencies=[Depends(require_trusted_origin), Depends(require_enabled)])
def start(payload: EmailRequest):
    enforce_reset_limits(payload.email, "start")
    try:
        # No account lookup here: the same code flow for every valid address.
        ticket = build_password_reset_otp_service().issue(payload.email)
    except OtpCooldownError:
        raise HTTPException(status_code=429, detail="Wait before requesting another code.",
                            headers={"Retry-After": "60"}) from None
    except (EmailConfigurationError, OtpConfigurationError, OtpDeliveryError, PyMongoError, RuntimeError):
        raise HTTPException(status_code=503, detail="Unable to send recovery code. Try again later.") from None
    return RegistrationChallengeResponse(
        challenge_id=ticket.challenge_id, expires_in=ticket.expires_in, resend_after=ticket.resend_after,
    )


@router.post("/complete", response_model=MessageResponse,
             dependencies=[Depends(require_trusted_origin), Depends(require_enabled)])
def complete(payload: PasswordResetRequest):
    enforce_reset_limits(payload.email, "complete")
    try:
        complete_password_reset(payload, build_password_reset_otp_service())
    except InvalidPasswordResetCode:
        raise HTTPException(status_code=400, detail="Password reset code is invalid or expired.") from None
    except (EmailConfigurationError, OtpConfigurationError, PyMongoError, RuntimeError, ValueError):
        raise HTTPException(status_code=503, detail="Password recovery could not be completed. Request a new code.") from None
    return MessageResponse(
        message="Recovery request processed. If an active, verified account exists, sign in with your new password."
    )
