"""Cryptographic primitives for registration email verification."""

import hashlib
import hmac
import os
import re
import secrets
from pathlib import Path
from typing import Mapping

from dotenv import load_dotenv


OTP_TTL_SECONDS = 600
OTP_RESEND_SECONDS = 60
OTP_MAX_ATTEMPTS = 5

_HEX_KEY = re.compile(r"[0-9a-fA-F]{64}", re.ASCII)
_CHALLENGE = re.compile(r"[A-Za-z0-9_-]{43}", re.ASCII)
_CODE = re.compile(r"[0-9]{6}", re.ASCII)


class OtpConfigurationError(ValueError):
    """OTP secret is missing or invalid."""


def load_otp_key(environ: Mapping[str, str] | None = None) -> bytes:
    """Require an independent 256-bit secret; never generate one at startup."""
    if environ is None:
        load_dotenv(Path(__file__).resolve().parents[2] / ".env")
        environ = os.environ

    encoded = environ.get("OTP_HMAC_KEY", "")
    if not _HEX_KEY.fullmatch(encoded):
        raise OtpConfigurationError("OTP_HMAC_KEY must contain 64 hexadecimal characters.")
    key = bytes.fromhex(encoded)
    if len(set(key)) == 1:
        raise OtpConfigurationError("OTP_HMAC_KEY must be generated randomly.")
    return key


def generate_code() -> str:
    return f"{secrets.randbelow(1_000_000):06d}"


def generate_challenge_id() -> str:
    return secrets.token_urlsafe(32)


def valid_challenge_id(value: str) -> bool:
    return isinstance(value, str) and bool(_CHALLENGE.fullmatch(value))


def valid_code(value: str) -> bool:
    return isinstance(value, str) and bool(_CODE.fullmatch(value))


def _digest(key: bytes, *parts: str) -> str:
    if not isinstance(key, bytes) or len(key) != 32:
        raise OtpConfigurationError("OTP key must be 32 bytes.")
    data = "\0".join(parts).encode("utf-8")
    return hmac.new(key, data, hashlib.sha256).hexdigest()


def registration_bucket(key: bytes, normalized_email: str) -> str:
    return _digest(key, "promptpilot-otp-v1", "registration-bucket", normalized_email)


def registration_code_digest(
    key: bytes, normalized_email: str, challenge_id: str, code: str,
) -> str:
    if not valid_challenge_id(challenge_id) or not valid_code(code):
        raise ValueError("Invalid verification input.")
    return _digest(
        key, "promptpilot-otp-v1", "registration-code",
        normalized_email, challenge_id, code,
    )
