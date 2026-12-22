"""Password recovery using a purpose-separated, single-use email OTP."""

import hmac
import secrets

from app.core.email_config import load_email_settings
from app.core.otp_security import load_otp_key, valid_code
from app.core.password_reset_config import password_reset_enabled
from app.database.repositories.otp_repository import OtpRepository, ensure_otp_indexes
from app.services.email_service import BrevoEmailSender
from app.services.otp_service import RegistrationOtpService


class InvalidPasswordResetCode(ValueError):
    """Invalid, expired or already consumed recovery code."""


def derive_reset_otp_key(master: bytes) -> bytes:
    if not isinstance(master, bytes) or len(master) != 32:
        raise ValueError("Invalid OTP master key.")
    # Different HMAC key = different email bucket and code digest.
    # Registration OTP and recovery OTP cannot be interchanged.
    return hmac.digest(master, b"promptpilot-password-reset-otp-v1", "sha256")


class PasswordResetEmailSender(BrevoEmailSender):
    def send_verification_code(self, recipient: str, code: str) -> None:
        if not valid_code(code):
            raise ValueError("Invalid recovery code.")
        self._send(
            recipient,
            "Reset your PromptPilot password",
            f"Your PromptPilot password reset code is: {code}\n\n"
            "Enter this code only on the PromptPilot password reset screen. "
            "It expires in ten minutes. If you did not request a reset, ignore this email.",
        )


def initialize_password_reset() -> None:
    if not password_reset_enabled():
        return
    load_otp_key()
    load_email_settings()
    # Same TTL collection, independent cryptographic namespaces.
    ensure_otp_indexes()


def build_password_reset_otp_service() -> RegistrationOtpService:
    return RegistrationOtpService(
        derive_reset_otp_key(load_otp_key()),
        OtpRepository(),
        PasswordResetEmailSender(load_email_settings()),
    )


def replace_verified_password(email: str, password: str) -> None:
    from app.core.security import hash_password
    from app.database.collections import get_users_collection
    from app.database.models.user import get_utc_now

    collection = get_users_collection()
    # Hash even when there is no eligible account. No public account lookup
    # result is returned. Never enable or create an account during recovery.
    new_hash = hash_password(password)
    current = collection.find_one(
        {"email": email, "is_active": True, "email_verified": True},
        {"_id": 0, "user_id": 1, "password_hash": 1, "credential_epoch": 1},
    )
    if not current:
        return
    old_hash = current.get("password_hash")
    if not isinstance(old_hash, str) or not old_hash.startswith("$argon2id$"):
        return
    identity = current.get("user_id")
    if not isinstance(identity, str) or not identity:
        return

    # Password and session epoch change together in ONE MongoDB document write.
    # Compare the old credential version to reject competing credential changes.
    collection.update_one(
        {
            "user_id": identity,
            "email": email,
            "is_active": True,
            "email_verified": True,
            "password_hash": old_hash,
            "credential_epoch": current.get("credential_epoch"),
        },
        {"$set": {
            "password_hash": new_hash,
            "credential_epoch": secrets.token_hex(16),
            "updated_at": get_utc_now(),
        }},
        upsert=False,
    )


def complete_password_reset(payload, otp_service, *, replace_password=None) -> None:
    # Consume proof before any credential modification. Failed DB operations
    # require a new code, rather than allowing replay of a consumed proof.
    if not otp_service.verify_and_consume(
        payload.email, payload.challenge_id, payload.code.get_secret_value(),
    ):
        raise InvalidPasswordResetCode("Invalid or expired password reset code.")
    if replace_password is None:
        replace_password = replace_verified_password
    replace_password(payload.email, payload.password.get_secret_value())
