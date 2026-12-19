"""Task history API endpoints for PromptPilot."""

import logging

from typing import Optional

from fastapi import APIRouter, HTTPException, Query, Depends, Response
from app.api.v1.dependencies import get_current_user, require_trusted_origin
from app.schemas.auth_schema import UserResponse

from app.schemas.task_schema import WorkflowStatus

from app.schemas.task_history_schema import (
    TaskHistoryResponse,
    TaskDetailResponse,
    StoredTaskDetail,
)


logger = logging.getLogger(__name__)

router = APIRouter()


# --------------------------------------------------
# 1. GET TASK HISTORY
# --------------------------------------------------

@router.get(
    "/tasks/history",
    response_model=TaskHistoryResponse,
    summary="Retrieve task history",
    description=(
        "Retrieve previously executed tasks with "
        "pagination and optional workflow status filtering."
    ),
)
def get_task_history_endpoint(
    page: int = Query(
        default=1,
        ge=1,
        description="Page number",
    ),
    page_size: int = Query(
        default=10,
        ge=1,
        le=100,
        description="Number of tasks per page",
    ),
    status: Optional[WorkflowStatus] = Query(
        default=None,
        description="Filter tasks by workflow status",
    ),
    current_user: UserResponse = Depends(get_current_user),
) -> TaskHistoryResponse:

    print(
        "\n[TASK HISTORY API] "
        "Retrieving task history..."
    )

    print(
        f"[TASK HISTORY API] Page: {page}"
    )

    print(
        f"[TASK HISTORY API] Page size: {page_size}"
    )

    print(
        f"[TASK HISTORY API] Status filter: {status}"
    )

    try:

        # Import locally to handle database connection
        # failures without preventing API startup.

        from app.database.repositories.task_repository import (
            get_task_history,
        )

        history = get_task_history(
            page=page,
            page_size=page_size,
            status=status,
            user_id=current_user.user_id,
        )

        response = TaskHistoryResponse(
            success=True,
            page=history["page"],
            page_size=history["page_size"],
            total_tasks=history["total_tasks"],
            total_pages=history["total_pages"],
            has_next_page=history["has_next_page"],
            has_previous_page=history["has_previous_page"],
            tasks=history["tasks"],
        )

        print(
            f"[TASK HISTORY API] "
            f"Total tasks: {response.total_tasks}"
        )

        print(
            f"[TASK HISTORY API] "
            f"Returned tasks: {len(response.tasks)}"
        )

        print(
            "[TASK HISTORY API] "
            "Task history retrieved successfully."
        )

        return response

    except Exception:

        logger.exception(
            "Unable to retrieve task history."
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Task history is currently unavailable. "
                "Please try again later."
            ),
        ) from None


# --------------------------------------------------
# 2. GET SPECIFIC TASK DETAILS
# --------------------------------------------------

@router.get(
    "/tasks/{task_id}",
    response_model=TaskDetailResponse,
    summary="Retrieve task details",
    description=(
        "Retrieve complete execution details, agent "
        "results and generated files for a specific task."
    ),
)
def get_task_details_endpoint(
    task_id: str,
    current_user: UserResponse = Depends(get_current_user),
) -> TaskDetailResponse:

    print(
        "\n[TASK HISTORY API] "
        "Retrieving task details..."
    )

    # ----------------------------------------------
    # VALIDATE TASK ID
    # ----------------------------------------------

    task_id = task_id.strip()

    if (
        len(task_id) != 32
        or any(
            character not in "0123456789abcdef"
            for character in task_id
        )
    ):

        raise HTTPException(
            status_code=400,
            detail="Invalid task ID format.",
        )

    print(
        f"[TASK HISTORY API] Task ID: {task_id}"
    )

    # ----------------------------------------------
    # RETRIEVE TASK FROM MONGODB
    # ----------------------------------------------

    try:

        from app.database.repositories.task_repository import (
            get_task_by_id,
        )

        task = get_task_by_id(
            task_id=task_id,
            user_id=current_user.user_id,
        )

    except Exception:

        logger.exception(
            "Unable to retrieve task details. Task ID: %s",
            task_id,
        )

        raise HTTPException(
            status_code=503,
            detail=(
                "Task details are currently unavailable. "
                "Please try again later."
            ),
        ) from None

    # ----------------------------------------------
    # HANDLE TASK NOT FOUND
    # ----------------------------------------------

    if task is None:

        print(
            "[TASK HISTORY API] Task not found."
        )

        raise HTTPException(
            status_code=404,
            detail="Task not found.",
        )

    # ----------------------------------------------
    # BUILD STRUCTURED TASK DETAIL RESPONSE
    # ----------------------------------------------

    try:

        stored_task = StoredTaskDetail(
            **task
        )

        response = TaskDetailResponse(
            success=True,
            task=stored_task,
        )

    except Exception:

        logger.exception(
            "Invalid stored task data. Task ID: %s",
            task_id,
        )

        raise HTTPException(
            status_code=500,
            detail=(
                "The stored task could not be processed."
            ),
        ) from None

    print(
        "[TASK HISTORY API] "
        "Task details retrieved successfully."
    )

    return response



# --------------------------------------------------
# 3. DELETE A FINISHED TASK
# --------------------------------------------------

@router.delete(
    "/tasks/{task_id}",
    status_code=204,
    response_class=Response,
    dependencies=[Depends(require_trusted_origin)],
    summary="Delete an owned finished task and its associated files",
)
def delete_task_endpoint(
    task_id: str,
    current_user: UserResponse = Depends(get_current_user),
) -> Response:
    from app.core.task_workspace import validate_workspace_task_id
    from app.database.repositories.task_repository import TaskRepositoryError
    from app.services.task_deletion_service import (
        TaskDeletionBlocked,
        TaskDeletionUnavailable,
        delete_owned_task,
    )

    try:
        validate_workspace_task_id(task_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid task ID format.") from None

    try:
        deleted = delete_owned_task(task_id, user_id=current_user.user_id)
    except TaskDeletionBlocked as error:
        raise HTTPException(status_code=409, detail=str(error)) from None
    except TaskDeletionUnavailable as error:
        raise HTTPException(status_code=503, detail=str(error)) from None
    except TaskRepositoryError:
        raise HTTPException(
            status_code=503,
            detail="Task deletion could not be confirmed. Refresh and retry if needed.",
        ) from None

    if not deleted:
        # A missing and a foreign task must have the same response.
        raise HTTPException(status_code=404, detail="Task not found.")

    return Response(status_code=204, headers={"Cache-Control": "no-store"})
