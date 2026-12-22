"""Main FastAPI application for PromptPilot."""

from contextlib import asynccontextmanager
import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from app.services.password_reset_service import initialize_password_reset
from app.api.v1.router import api_router
from app.core.auth_config import get_auth_settings
from app.core.frontend import install_frontend_routes
from app.core.security import get_dummy_password_hash
from app.database.collections import ensure_auth_indexes
from app.database.repositories.task_repository import (
    initialize_task_indexes,
)
from app.services.verified_registration_service import (
    initialize_verified_registration,
)


# --------------------------------------------------
# APPLICATION LIFESPAN
# --------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):

    # Initialize authentication database indexes.
    await run_in_threadpool(ensure_auth_indexes)

    # Initialize OTP verification settings and indexes
    # when verified registration is enabled.
    await run_in_threadpool(initialize_verified_registration)

    # Initialize task database indexes.
    await run_in_threadpool(initialize_task_indexes)

    # Prepare the dummy password hash for secure login.
    await run_in_threadpool(get_dummy_password_hash)

    await run_in_threadpool(initialize_password_reset)

    yield


# --------------------------------------------------
# FASTAPI APPLICATION
# --------------------------------------------------

auth_settings = get_auth_settings()

app = FastAPI(
    title="PromptPilot API",
    description="AI-Powered Automated Agent Execution Platform",
    version="1.0.0",
    lifespan=lifespan,
)


# --------------------------------------------------
# CORS CONFIGURATION
# --------------------------------------------------

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(auth_settings.allowed_origins),
    allow_credentials=True,
    allow_methods=[
        "GET",
        "HEAD",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS",
    ],
    allow_headers=[
        "Accept",
        "Content-Type",
        "Authorization",
    ],
)


# --------------------------------------------------
# PRIVATE API CACHE PROTECTION
# --------------------------------------------------

@app.middleware("http")
async def prevent_private_api_caching(request, call_next):

    response = await call_next(request)

    if request.url.path.startswith("/api/v1/"):
        response.headers["Cache-Control"] = "no-store"

    return response


# --------------------------------------------------
# REGISTER API ROUTER
# --------------------------------------------------

app.include_router(api_router)


# --------------------------------------------------
# FRONTEND / CLOUD DEPLOYMENT CONFIGURATION
# --------------------------------------------------

frontend_dist = os.getenv("PROMPTPILOT_FRONTEND_DIST")

if frontend_dist:

    # Serve the compiled React frontend in production.
    install_frontend_routes(
        app,
        Path(frontend_dist),
    )

else:

    # Retain the existing local development root endpoint.
    @app.get("/")
    def home():

        return {
            "message": "Welcome to PromptPilot API",
            "status": "running",
            "version": "1.0.0",
        }


# --------------------------------------------------
# HEALTH CHECK ENDPOINT
# --------------------------------------------------

@app.get("/health")
def health_check():

    return {
        "status": "healthy",
        "application": "PromptPilot",
    }