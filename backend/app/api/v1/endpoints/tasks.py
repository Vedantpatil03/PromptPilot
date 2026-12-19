"""Task execution API endpoints for PromptPilot."""

from typing import Optional

from fastapi import APIRouter, Form, File, UploadFile, Depends
from app.api.v1.dependencies import get_current_user, require_trusted_origin
from app.schemas.auth_schema import UserResponse

from app.schemas.task_schema import TaskResponse
from app.services.task_service import execute_task


router = APIRouter()


# --------------------------------------------------
# EXECUTE MULTI-AGENT TASK
# --------------------------------------------------

@router.post(
    "/tasks/execute",
    response_model=TaskResponse,
    dependencies=[Depends(require_trusted_origin)],
    summary="Execute a multi-agent task",
    description=(
        "Submit a natural language prompt with an optional "
        "PDF, CSV or XLSX file. PromptPilot automatically "
        "plans and executes the task using specialized agents."
    ),
)
def execute_task_endpoint(
    prompt: str = Form(
        ...,
        min_length=1,
        max_length=10000,
        description="User's natural language task"
    ),
    file: Optional[UploadFile] = File(
        default=None,
        description="Optional PDF, CSV or XLSX file"
    ),
    current_user: UserResponse = Depends(get_current_user),
):

    result = execute_task(
        prompt=prompt,
        upload_file=file,
        user_id=current_user.user_id,
    )

    return result
