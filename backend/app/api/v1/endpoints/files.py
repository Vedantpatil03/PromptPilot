"""Download only files recorded on an authenticated user's completed task."""

from pathlib import Path, PureWindowsPath
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import FileResponse

from app.api.v1.dependencies import get_current_user
from app.core.task_workspace import TaskWorkspace, validate_workspace_task_id
from app.database.repositories.task_repository import get_task_by_id, TaskRepositoryError
from app.schemas.auth_schema import UserResponse
from app.services.task_service import ALLOWED_OUTPUT_EXTENSIONS, resolve_generated_file


router = APIRouter()

MEDIA_TYPES = {
    ".pdf": "application/pdf",
    ".txt": "text/plain",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".csv": "text/csv",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
}


def unavailable_file():
    # Do not disclose whether another account owns the requested task/file.
    return HTTPException(status_code=404, detail="Requested file was not found.")


def validate_download_path(file_path: str, *, user_id: str) -> Path:
    """Authorize a task-relative file using the current user's task record."""
    if (
        not isinstance(file_path, str)
        or not file_path
        or len(file_path) > 1024
        or "\\" in file_path
        or ":" in file_path
        or any(ord(char) < 32 for char in file_path)
        or Path(file_path).is_absolute()
        or PureWindowsPath(file_path).is_absolute()
        or PureWindowsPath(file_path).drive
    ):
        raise unavailable_file()

    parts = file_path.split("/")
    if len(parts) < 2:
        raise unavailable_file()

    for part in parts:
        if (
            part in {"", ".", ".."}
            or part.startswith(".")
            or part.endswith((" ", "."))
            or PureWindowsPath(part).is_reserved()
            or any(char in part for char in '<>"|?*')
        ):
            raise unavailable_file()

    try:
        task_id = validate_workspace_task_id(parts[0])
        workspace = TaskWorkspace(user_id, task_id)
    except ValueError:
        raise unavailable_file() from None

    relative_path = "/".join(parts[1:])

    if Path(relative_path).suffix.lower() not in ALLOWED_OUTPUT_EXTENSIONS:
        raise unavailable_file()

    # Ownership and generated-file authorization precede filesystem lookup.
    try:
        task = get_task_by_id(task_id=task_id, user_id=user_id)
    except TaskRepositoryError:
        raise HTTPException(
            status_code=503, detail="File storage is temporarily unavailable."
        ) from None

    if task is None:
        raise unavailable_file()

    expected_url = f"/api/v1/files/download/{task_id}/" + quote(relative_path, safe="/")
    registered_files = task.get("generated_files")

    if not isinstance(registered_files, list) or not any(
        isinstance(record, dict) and record.get("download_url") == expected_url
        for record in registered_files
    ):
        raise unavailable_file()

    try:
        candidate = workspace.output_path(
            workspace.output_dir.joinpath(*parts[1:])
        )
        resolved = resolve_generated_file(candidate, workspace=workspace)
    except (OSError, ValueError, RuntimeError):
        raise unavailable_file() from None

    if resolved is None:
        raise unavailable_file()

    return resolved


@router.get(
    "/files/download/{file_path:path}",
    summary="Download an owned generated file",
    response_class=FileResponse,
)
def download_file(
    file_path: str,
    current_user: UserResponse = Depends(get_current_user),
):
    requested_file = validate_download_path(file_path, user_id=current_user.user_id)

    return FileResponse(
        path=str(requested_file),
        media_type=MEDIA_TYPES.get(requested_file.suffix.lower(), "application/octet-stream"),
        filename=requested_file.name,
        headers={
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store",
        },
    )
