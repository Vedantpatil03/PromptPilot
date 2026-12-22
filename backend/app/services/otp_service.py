"""Internal OTP orchestration. Not yet exposed to public endpoints."""

from dataclasses import dataclass
from datetime import datetime, timedelta, timezone

from app.core.email_config import EmailConfigurationError, validate_email_address, load_email_settings
from app.core.otp_security import (
    OTP_MAX_ATTEMPTS, OTP_RESEND_SECONDS, OTP_TTL_SECONDS,
    generate_challenge_id, generate_code, load_otp_key,
    registration_bucket, registration_code_digest, valid_challenge_id, valid_code,
)
from app.database.repositories.otp_repository import OtpRepository
from app.services.email_service import BrevoEmailSender, EmailDeliveryError


class OtpDeliveryError(RuntimeError):
    """A registration verification email could not be issued."""


@dataclass(frozen=True)
class ChallengeTicket:
    challenge_id: str
    expires_in: int
    resend_after: int


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _normalized_email(email: str) -> str:
    if not isinstance(email, str):
        raise EmailConfigurationError("Expected a valid email address.")
    # Match the existing case-insensitive login scheme. The sender adapter
    # deliberately supports a conservative ASCII single-address format.
    return validate_email_address(email.strip()).casefold()


class RegistrationOtpService:
    def __init__(self, key: bytes, repository, sender, *, clock=_utc_now):
        if not isinstance(key, bytes) or len(key) != 32:
            raise ValueError("OTP key must be 32 bytes.")
        self._key = key
        self._repository = repository
        self._sender = sender
        self._clock = clock

    def issue(self, email: str) -> ChallengeTicket:
        email = _normalized_email(email)
        now = self._clock()
        challenge_id = generate_challenge_id()
        code = generate_code()
        bucket = registration_bucket(self._key, email)
        record = {
            "_id": bucket,
            "challenge_id": challenge_id,
            "code_digest": registration_code_digest(self._key, email, challenge_id, code),
            "status": "pending",
            "attempts_remaining": OTP_MAX_ATTEMPTS,
            "created_at": now,
            "expires_at": now + timedelta(seconds=OTP_TTL_SECONDS),
            "resend_after": now + timedelta(seconds=OTP_RESEND_SECONDS),
        }
        # Never send a code before its bucket has been reserved successfully.
        self._repository.reserve(record, now)

        try:
            self._sender.send_verification_code(email, code)
        except EmailDeliveryError:
            self._repository.mark_delivery_failed(bucket, challenge_id)
            raise OtpDeliveryError("Unable to send verification email. Try again later.") from None

        activated_at = self._clock()
        if not self._repository.activate(bucket, challenge_id, activated_at):
            raise OtpDeliveryError("Unable to activate verification challenge. Try again later.")

        # No plaintext OTP, digest or raw email is returned in this ticket.
        return ChallengeTicket(
            challenge_id,
            max(0, int((record["expires_at"] - activated_at).total_seconds())),
            max(0, int((record["resend_after"] - activated_at).total_seconds())),
        )

    def verify_and_consume(self, email: str, challenge_id: str, code: str) -> bool:
        """For the future complete-registration operation, not a login grant.

        Call with the same validated email that will be used to create the
        account. On success the code is consumed even if account creation
        later fails. The user must request a fresh challenge in that case.
        """
        if not valid_challenge_id(challenge_id) or not valid_code(code):
            return False
        try:
            email = _normalized_email(email)
        except EmailConfigurationError:
            return False
        bucket = registration_bucket(self._key, email)
        digest = registration_code_digest(self._key, email, challenge_id, code)
        return self._repository.verify_and_consume(bucket, challenge_id, digest, self._clock())


def build_registration_otp_service() -> RegistrationOtpService:
    """Explicit factory: missing secrets do not break existing login imports."""
    key = load_otp_key()
    sender = BrevoEmailSender(load_email_settings())
    return RegistrationOtpService(key, OtpRepository(), sender)
