"""Main API router for PromptPilot."""

from fastapi import APIRouter, Depends
from app.api.v1.endpoints import password_reset

from app.api.v1.dependencies import get_current_user

from app.api.v1.endpoints import (
    auth,
    verified_registration,
    chat,
    tasks,
    files,
    agents,
    task_history,
)


# --------------------------------------------------
# CREATE MAIN API ROUTER
# --------------------------------------------------

api_router = APIRouter(prefix="/api/v1")


# --------------------------------------------------
# 1. AUTHENTICATION
# --------------------------------------------------

api_router.include_router(auth.router)

api_router.include_router(password_reset.router)
# --------------------------------------------------
# 2. EMAIL VERIFICATION AND REGISTRATION
# --------------------------------------------------

api_router.include_router(verified_registration.router)


# --------------------------------------------------
# 3. AI CHAT
# --------------------------------------------------

api_router.include_router(
    chat.router,
    tags=["AI Chat"],
)


# --------------------------------------------------
# 4. TASK EXECUTION
# --------------------------------------------------

api_router.include_router(
    tasks.router,
    tags=["Task Execution"],
)


# --------------------------------------------------
# 5. FILE MANAGEMENT
# --------------------------------------------------

api_router.include_router(
    files.router,
    tags=["File Management"],
)


# --------------------------------------------------
# 6. AI AGENTS
# --------------------------------------------------

api_router.include_router(
    agents.router,
    tags=["Agents"],
    dependencies=[Depends(get_current_user)],
)


# --------------------------------------------------
# 7. TASK HISTORY
# --------------------------------------------------

api_router.include_router(
    task_history.router,
    tags=["Task History"],
)