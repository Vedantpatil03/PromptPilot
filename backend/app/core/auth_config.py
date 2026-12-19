"""Environment-controlled authentication configuration."""

import os
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlsplit

from dotenv import load_dotenv


_LOOPBACK = {"localhost", "127.0.0.1", "::1"}
_DEFAULT_ORIGINS = (
    "http://localhost:5173,http://127.0.0.1:5173,"
    "http://localhost:8000,http://127.0.0.1:8000"
)


def is_loopback_host(host: str | None) -> bool:
    return host is not None and host.lower() in _LOOPBACK


def _read_bool(name: str, default: bool) -> bool:
    value = os.getenv(name, str(default)).strip().lower()

    if value in ("true", "1"):
        return True
    if value in ("false", "0"):
        return False

    raise ValueError(f"{name} must be true or false.")


def _read_origins(cookie_secure: bool) -> tuple[str, ...]:
    origins = tuple(dict.fromkeys(
        part.strip().rstrip("/")
        for part in os.getenv("AUTH_ALLOWED_ORIGINS", _DEFAULT_ORIGINS).split(",")
        if part.strip()
    ))

    if not origins:
        raise ValueError("AUTH_ALLOWED_ORIGINS must not be empty.")

    for origin in origins:
        parsed = urlsplit(origin)

        if (
            parsed.scheme not in ("http", "https")
            or not parsed.hostname
            or parsed.username is not None
            or parsed.password is not None
            or parsed.path
            or parsed.query
            or parsed.fragment
            or "*" in origin
        ):
            raise ValueError("AUTH_ALLOWED_ORIGINS requires exact HTTP(S) origins.")

        # Accessing port also validates the port number.
        _ = parsed.port

        local = is_loopback_host(parsed.hostname)

        if not cookie_secure and not local:
            raise ValueError("Insecure authentication cookies are localhost-only.")

        if parsed.scheme != "https" and not local:
            raise ValueError("Non-local authentication origins require HTTPS.")

    return origins


@dataclass(frozen=True)
class AuthSettings:
    cookie_secure: bool
    registration_enabled: bool
    allowed_origins: tuple[str, ...]

    @property
    def cookie_name(self) -> str:
        return (
            "__Host-promptpilot_session"
            if self.cookie_secure
            else "promptpilot_session"
        )


@lru_cache(maxsize=1)
def get_auth_settings() -> AuthSettings:
    load_dotenv(Path(__file__).resolve().parents[2] / ".env")

    secure = _read_bool("AUTH_COOKIE_SECURE", True)
    registration = _read_bool("AUTH_REGISTRATION_ENABLED", False)
    origins = _read_origins(secure)

    # Until email verification or invitation-based registration is added,
    # self-registration is deliberately limited to local development.
    if registration and any(
        not is_loopback_host(urlsplit(origin).hostname) for origin in origins
    ):
        raise ValueError("Public registration is not enabled in this version.")

    return AuthSettings(
        cookie_secure=secure,
        registration_enabled=registration,
        allowed_origins=origins,
    )
