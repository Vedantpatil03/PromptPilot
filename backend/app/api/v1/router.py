"""Main API router for PromptPilot."""

from fastapi import APIRouter, Depends
from app.api.v1.dependencies import get_current_user

from app.api.v1.endpoints import (
    auth,
    chat,
    tasks,
    files,
    agents,
    task_history,
)


api_router = APIRouter(prefix="/api/v1")

api_router.include_router(auth.router)
api_router.include_router(chat.router, tags=["AI Chat"])
api_router.include_router(tasks.router, tags=["Task Execution"])
api_router.include_router(files.router, tags=["File Management"])
api_router.include_router(agents.router, tags=["Agents"], dependencies=[Depends(get_current_user)])
api_router.include_router(task_history.router, tags=["Task History"])
