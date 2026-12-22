"""Render entry point for a restricted, single-origin demo deployment."""

import os
from pathlib import Path
from urllib.parse import urlsplit

DEMO_DATABASE = "promptpilot_render_demo"


def configure_environment(environ) -> int:
    # Render provides its actual HTTPS URL at runtime. Do not guess the
    # subdomain or allow an untrusted request to choose the allowed origin.
    external_url = environ.get("RENDER_EXTERNAL_URL", "").strip().rstrip("/")
    configured = environ.get("AUTH_ALLOWED_ORIGINS", "").strip().rstrip("/")
    origin = external_url or configured
    parsed = urlsplit(origin)
    if (
        parsed.scheme != "https"
        or not parsed.hostname
        or parsed.username is not None
        or parsed.password is not None
        or parsed.path
        or parsed.query
        or parsed.fragment
        or "*" in origin
        or "," in origin
    ):
        raise RuntimeError("An exact HTTPS deployment origin is required.")
    _ = parsed.port

    if configured and configured != origin:
        raise RuntimeError("AUTH_ALLOWED_ORIGINS must match the deployment URL.")

    if environ.get("AUTH_COOKIE_SECURE", "true").lower().strip() != "true":
        raise RuntimeError("Secure authentication cookies are required.")
    if environ.get("AUTH_REGISTRATION_ENABLED", "false").lower().strip() != "false":
        raise RuntimeError("Public registration must remain disabled.")

    if environ.get("DATABASE_NAME") != DEMO_DATABASE:
        raise RuntimeError("Use the dedicated PromptPilot Render demo database.")

    for key in ("MONGODB_URI", "GROQ_API_KEY", "TAVILY_API_KEY"):
        value = environ.get(key, "").strip()
        if not value or value.startswith("REPLACE_"):
            raise RuntimeError(f"{key} must be set in Render.")

    environ.update({
        "AUTH_ALLOWED_ORIGINS": origin,
        "AUTH_COOKIE_SECURE": "true",
        "AUTH_REGISTRATION_ENABLED": "false",
        "DEBUG": "false",
        "MONGODB_DATABASE": DEMO_DATABASE,
    })
    # Fixed, deployment-owned path from the Dockerfile.
    if not environ.get("PROMPTPILOT_FRONTEND_DIST"):
        raise RuntimeError("PROMPTPILOT_FRONTEND_DIST is required.")
    if not Path(environ["PROMPTPILOT_FRONTEND_DIST"]).is_dir():
        raise RuntimeError("Compiled frontend directory is unavailable.")

    port = int(environ.get("PORT", "10000"))
    if not 1 <= port <= 65535:
        raise RuntimeError("Invalid server port.")
    return port


def main() -> None:
    port = configure_environment(os.environ)
    # Only enable the Render edge adapter in the actual Render deployment.
    if os.environ.get("RENDER") != "true":
        raise RuntimeError("This entry point requires Render's environment.")

    origin = urlsplit(os.environ["AUTH_ALLOWED_ORIGINS"])
    hostname = origin.hostname or ""
    if not hostname.endswith(".onrender.com") or origin.port not in (None, 443):
        raise RuntimeError("The demo requires its assigned HTTPS Render hostname.")

    # Import and wrap the real FastAPI app after validating its environment.
    # Render terminates external TLS; the internal proxy hop is HTTP.
    import uvicorn
    from app.main import app
    from app.core.render_https import RenderHttpsMiddleware

    uvicorn.run(
        RenderHttpsMiddleware(app, hostname),
        host="0.0.0.0",
        port=port,
        workers=1,
        # Keep the existing IP rate-limit protection: don't let Uvicorn
        # replace request.client with a client-supplied forwarded address.
        proxy_headers=False,
    )


if __name__ == "__main__":
    main()
