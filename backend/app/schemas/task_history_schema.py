
"""Task history API schemas for PromptPilot."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.schemas.task_schema import (
    TaskResponse,
    WorkflowStatus,
    ExecutionSummary,
    GeneratedFile,
)


# --------------------------------------------------
# 1. INDIVIDUAL TASK HISTORY ITEM
# --------------------------------------------------

class TaskHistoryItem(BaseModel):
    """Lightweight task record for history listings."""

    task_id: str

    prompt: str

    success: bool

    status: WorkflowStatus

    uploaded_file: Optional[str] = None

    execution_summary: ExecutionSummary = Field(
        default_factory=ExecutionSummary
    )

    generated_files: list[GeneratedFile] = Field(
        default_factory=list
    )

    execution_time_seconds: float = Field(
        default=0.0,
        ge=0,
    )

    created_at: datetime

    completed_at: datetime


# --------------------------------------------------
# 2. PAGINATED TASK HISTORY RESPONSE
# --------------------------------------------------

class TaskHistoryResponse(BaseModel):
    """Response containing paginated task history."""

    success: bool = True

    page: int = Field(
        default=1,
        ge=1,
    )

    page_size: int = Field(
        default=10,
        ge=1,
        le=100,
    )

    total_tasks: int = Field(
        default=0,
        ge=0,
    )

    total_pages: int = Field(
        default=0,
        ge=0,
    )

    has_next_page: bool = False

    has_previous_page: bool = False

    tasks: list[TaskHistoryItem] = Field(
        default_factory=list
    )


# --------------------------------------------------
# 3. STORED TASK DETAILS
# --------------------------------------------------

class StoredTaskDetail(TaskResponse):
    """Complete stored task with database timestamps."""

    created_at: datetime

    completed_at: datetime


# --------------------------------------------------
# 4. INDIVIDUAL TASK DETAILS RESPONSE
# --------------------------------------------------

class TaskDetailResponse(BaseModel):
    """Response containing a complete task record."""

    success: bool = True

    task: StoredTaskDetail
