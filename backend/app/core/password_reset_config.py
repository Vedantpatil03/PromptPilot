"""Opt-in account recovery, independent of public registration."""

import os
from typing import Mapping


def password_reset_enabled(environ: Mapping[str, str] | None = None) -> bool:
    if environ is None:
        from app.core.auth_config import get_auth_settings
        get_auth_settings()  # load the backend environment
        environ = os.environ
    flag = environ.get("AUTH_PASSWORD_RESET_ENABLED", "false").strip().lower()
    if flag not in ("true", "false", "1", "0"):
        raise ValueError("AUTH_PASSWORD_RESET_ENABLED must be true or false.")
    return flag in ("true", "1")


def password_reset_rate_rules(email: str, action: str) -> tuple:
    normalized = email.strip().casefold()
    if action == "start":
        return (
            ("reset-start-email-15m", normalized, 3, 900),
            ("reset-start-email-day", normalized, 5, 86400),
            ("reset-start-global-minute", "all", 6, 60),
            ("reset-start-global-day", "all", 40, 86400),
        )
    if action == "complete":
        return (
            ("reset-complete-email-10m", normalized, 10, 600),
            ("reset-complete-global-10m", "all", 60, 600),
        )
    raise ValueError("Unknown password reset action.")
