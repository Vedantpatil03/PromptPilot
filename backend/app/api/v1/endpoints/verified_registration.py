"""Feature-gated, same-origin registration via emailed verification code."""

from fastapi import APIRouter, Depends, HTTPException
from pymongo.errors import PyMongoError

from app.api.v1.dependencies import require_safe_auth_transport, require_trusted_origin
from app.api.v1.endpoints.auth import PrivateAuthRoute
from app.core.email_config import EmailConfigurationError
from app.core.otp_security import OtpConfigurationError
from app.core.registration_policy import get_registration_mode, registration_rate_rules
from app.database.repositories.auth_rate_limit_repository import consume_rate_limit
from app.database.repositories.otp_repository import OtpCooldownError
from app.schemas.auth_schema import EmailRequest, MessageResponse
from app.schemas.verified_registration_schema import (
    RegistrationChallengeResponse, RegistrationModeResponse, VerifiedRegisterRequest,
)
from app.services.otp_service import OtpDeliveryError, build_registration_otp_service
from app.services.verified_registration_service import (
    InvalidRegistrationCodeError, complete_verified_registration,
)


router = APIRouter(
    prefix="/auth/registration",
    tags=["Email verification"],
    route_class=PrivateAuthRoute,
)


def require_verified_registration() -> None:
    if get_registration_mode() != "verified":
        raise HTTPException(status_code=403, detail="Email registration is unavailable.")


def _enforce_limits(email: str, operation: str) -> None:
    for scope, identity, limit, seconds in registration_rate_rules(email, operation):
        try:
            result = consume_rate_limit(scope, identity, limit, seconds)
        except (PyMongoError, RuntimeError):
            raise HTTPException(
                status_code=503, detail="Registration service temporarily unavailable.",
            ) from None
        if not result.allowed:
            raise HTTPException(
                status_code=429, detail="Too many registration requests. Try again later.",
                headers={"Retry-After": str(result.retry_after)},
            )


@router.get(
    "/status",
    response_model=RegistrationModeResponse,
    dependencies=[Depends(require_safe_auth_transport)],
)
def registration_status():
    return RegistrationModeResponse(mode=get_registration_mode())


@router.post(
    "/start",
    response_model=RegistrationChallengeResponse,
    dependencies=[Depends(require_trusted_origin), Depends(require_verified_registration)],
)
def start_registration(payload: EmailRequest):
    _enforce_limits(payload.email, "start")
    try:
        # No user lookup: an existing address receives the same flow as a
        # new address, without indicating account existence in the response.
        ticket = build_registration_otp_service().issue(payload.email)
    except OtpCooldownError:
        raise HTTPException(
            status_code=429, detail="Wait before requesting another code.",
            headers={"Retry-After": "60"},
        ) from None
    except EmailConfigurationError:
        # Could be unsupported email format or invalid sender configuration.
        # Do not reveal provider settings or submitted address.
        raise HTTPException(status_code=422, detail="Unable to process email verification.") from None
    except (OtpConfigurationError, OtpDeliveryError, PyMongoError, RuntimeError):
        raise HTTPException(
            status_code=503, detail="Unable to send verification email. Try again later.",
        ) from None

    return RegistrationChallengeResponse(
        challenge_id=ticket.challenge_id,
        expires_in=ticket.expires_in,
        resend_after=ticket.resend_after,
    )


@router.post(
    "/complete",
    response_model=MessageResponse,
    dependencies=[Depends(require_trusted_origin), Depends(require_verified_registration)],
)
def finish_registration(payload: VerifiedRegisterRequest):
    _enforce_limits(payload.email, "complete")
    try:
        complete_verified_registration(payload, build_registration_otp_service())
    except InvalidRegistrationCodeError:
        raise HTTPException(
            status_code=400, detail="Verification code is invalid or expired.",
        ) from None
    except (EmailConfigurationError, OtpConfigurationError, PyMongoError, RuntimeError):
        raise HTTPException(
            status_code=503, detail="Registration temporarily unavailable. Request a new code later.",
        ) from None
    except ValueError:
        raise HTTPException(
            status_code=422, detail="Invalid registration request. Request a new code.",
        ) from None

    # Same message for a newly inserted account and an existing account.
    # No session or credential is returned; explicitly sign in afterwards.
    return MessageResponse(
        message="Email verification completed. If your account is ready, sign in to continue."
    )
