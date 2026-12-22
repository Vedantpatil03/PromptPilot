"""Feature gating and conservative demo budgets for verified registration."""

import os
from typing import Literal, Mapping


RegistrationMode = Literal["disabled", "local", "verified"]


class RegistrationConfigurationError(ValueError):
    """Unsafe registration settings."""


def resolve_registration_mode(
    legacy_enabled: bool, environ: Mapping[str, str],
) -> RegistrationMode:
    flag = environ.get("AUTH_PUBLIC_REGISTRATION_ENABLED", "false").strip().lower()
    if flag not in ("true", "1", "false", "0"):
        raise RegistrationConfigurationError(
            "AUTH_PUBLIC_REGISTRATION_ENABLED must be true or false."
        )
    verified = flag in ("true", "1")
    # The existing legacy endpoint is intentionally localhost-only and
    # must be disabled whenever the OTP-protected flow is selected.
    if verified and legacy_enabled:
        raise RegistrationConfigurationError(
            "Disable AUTH_REGISTRATION_ENABLED before enabling verified registration."
        )
    if verified:
        return "verified"
    return "local" if legacy_enabled else "disabled"


def get_registration_mode() -> RegistrationMode:
    from app.core.auth_config import get_auth_settings
    return resolve_registration_mode(get_auth_settings().registration_enabled, os.environ)


def registration_rate_rules(email: str, operation: str) -> tuple:
    """Fixed-window budgets checked before email or password work.

    The actual Render peer is shared across visitors, so use normalized
    email and explicit service-wide budgets, not untrusted forwarded IPs.
    """
    email = email.strip().casefold()
    if operation == "start":
        return (
            ("otp-start-email-15m", email, 3, 900),
            ("otp-start-email-day", email, 5, 86400),
            ("otp-start-global-minute", "all", 8, 60),
            ("otp-start-global-day", "all", 40, 86400),
        )
    if operation == "complete":
        return (
            ("otp-complete-email-10m", email, 10, 600),
            ("otp-complete-global-10m", "all", 60, 600),
        )
    raise ValueError("Unknown registration operation.")
