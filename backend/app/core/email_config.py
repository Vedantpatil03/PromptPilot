"""Settings for transactional email; loaded only when explicitly needed."""

import os
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Mapping

from dotenv import load_dotenv


class EmailConfigurationError(ValueError):
    """Email delivery is not configured correctly."""


# Conservative single-address validation. No display names, lists, whitespace
# or control characters. Public registration will also validate via EmailStr.
_LOCAL = re.compile(r"[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+", re.ASCII)
_LABEL = re.compile(r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?", re.ASCII)


def validate_email_address(value: str) -> str:
    if not isinstance(value, str) or len(value) > 254 or value.count("@") != 1:
        raise EmailConfigurationError("Expected a single valid email address.")

    local, domain = value.split("@")
    labels = domain.split(".")
    if (
        not local or len(local) > 64 or not _LOCAL.fullmatch(local)
        or local.startswith(".") or local.endswith(".") or ".." in local
        or len(labels) < 2 or any(not _LABEL.fullmatch(label) for label in labels)
    ):
        raise EmailConfigurationError("Expected a single valid email address.")

    return value


@dataclass(frozen=True)
class EmailSettings:
    api_key: str = field(repr=False)
    from_address: str
    from_name: str


def load_email_settings(environ: Mapping[str, str] | None = None) -> EmailSettings:
    """Fail closed when called with missing settings, not on app import."""
    if environ is None:
        load_dotenv(Path(__file__).resolve().parents[2] / ".env")
        environ = os.environ

    key = environ.get("BREVO_API_KEY", "").strip()
    address = environ.get("EMAIL_FROM_ADDRESS", "").strip()
    name = environ.get("EMAIL_FROM_NAME", "PromptPilot").strip()

    if (
        not key or key.startswith("REPLACE_")
        or not key.isascii() or any(c.isspace() or ord(c) < 33 or ord(c) > 126 for c in key)
    ):
        raise EmailConfigurationError("BREVO_API_KEY must be configured securely.")

    try:
        validate_email_address(address)
    except EmailConfigurationError:
        raise EmailConfigurationError("EMAIL_FROM_ADDRESS must be a verified sender address.") from None

    if not 1 <= len(name) <= 100 or any(not char.isprintable() for char in name):
        raise EmailConfigurationError("EMAIL_FROM_NAME is invalid.")

    return EmailSettings(api_key=key, from_address=address, from_name=name)
