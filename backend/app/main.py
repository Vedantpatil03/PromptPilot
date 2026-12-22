"""Main FastAPI application for PromptPilot."""

from contextlib import asynccontextmanager
import os
from pathlib import Path

from fastapi import FastAPI
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.router import api_router
from app.core.auth_config import get_auth_settings
from app.core.frontend import install_frontend_routes
from app.core.security import get_dummy_password_hash
from app.database.collections import ensure_auth_indexes
from app.database.repositories.task_repository import initialize_task_indexes


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Fail startup rather than accepting authentication against a database
    # that has not enforced its unique and expiration indexes.
    await run_in_threadpool(ensure_auth_indexes)
    await run_in_threadpool(initialize_task_indexes)
    await run_in_threadpool(get_dummy_password_hash)
    yield


auth_settings = get_auth_settings()

app = FastAPI(
    title="PromptPilot API",
    description="AI-Powered Automated Agent Execution Platform",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(auth_settings.allowed_origins),
    allow_credentials=True,
    allow_methods=["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Accept", "Content-Type", "Authorization"],
)

@app.middleware("http")
async def prevent_private_api_caching(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/api/v1/"):
        response.headers["Cache-Control"] = "no-store"
    return response


app.include_router(api_router)


# Serve the compiled React app only when the deployment explicitly opts in.
# The local API retains its existing root route.
frontend_dist = os.getenv("PROMPTPILOT_FRONTEND_DIST")
if frontend_dist:
    install_frontend_routes(app, Path(frontend_dist))
else:
    @app.get("/")
    def home():
        return {
            "message": "Welcome to PromptPilot API",
            "status": "running",
            "version": "1.0.0",
        }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "PromptPilot",
    }
