"""Owner-scoped disposal of finished task records and their private files."""

import logging
import shutil
import stat
from pathlib import Path

from app.core import task_workspace as storage
from app.core.task_workspace import TaskWorkspace, reject_redirect
from app.database.repositories.task_repository import (
    VALID_TASK_STATUSES,
    delete_completed_task_record,
    get_task_by_id,
)

logger = logging.getLogger(__name__)


class TaskDeletionBlocked(Exception):
    """The task or its storage cannot safely be deleted."""


class TaskDeletionUnavailable(Exception):
    """Cleanup was unsuccessful; the user can retry the request."""


def _existing_task_directory(root: Path, directory: Path) -> Path | None:
    """Check each component; a missing directory is already cleaned up."""
    # These paths come only from the canonical account and task IDs.
    relative = directory.relative_to(root)
    if len(relative.parts) != 2:
        raise ValueError("Invalid task storage scope.")
    current = root
    for component in (None, *relative.parts):
        if component is not None:
            current = current / component
        reject_redirect(current)
        try:
            info = current.lstat()
        except FileNotFoundError:
            return None
        if not stat.S_ISDIR(info.st_mode):
            raise ValueError("Task storage path is not a directory.")
    return directory


def _preflight_tree(directory: Path) -> None:
    """Reject redirected entries and special files before recursive deletion."""
    pending = [directory]
    while pending:
        current = pending.pop()
        reject_redirect(current)
        info = current.lstat()
        if stat.S_ISDIR(info.st_mode):
            pending.extend(current.iterdir())
        elif not stat.S_ISREG(info.st_mode):
            raise ValueError("Unsupported task storage entry.")


def delete_owned_task(task_id: str, *, user_id: str) -> bool:
    """Delete one finished task, never another task or account.

    The record remains available for retry if cleanup or database deletion
    fails. Existing missing directories are treated as already removed.
    Filesystem changes and MongoDB writes are not one atomic transaction.
    """
    workspace = TaskWorkspace(user_id, task_id)

    # Ownership must be verified before looking at any filesystem path.
    task = get_task_by_id(workspace.task_id, user_id=workspace.user_id)
    if task is None:
        return False
    if task.get("status") not in VALID_TASK_STATUSES:
        raise TaskDeletionBlocked("Only finished tasks can be deleted.")

    directories = (
        (storage.UPLOAD_ROOT, workspace.upload_dir),
        (storage.OUTPUT_ROOT, workspace.output_dir),
    )

    try:
        # Validate both trees before deleting either one. Never trust paths
        # supplied by the task response, agent output or browser.
        for root, directory in directories:
            if _existing_task_directory(root, directory) is not None:
                _preflight_tree(directory)
        for root, directory in directories:
            if _existing_task_directory(root, directory) is not None:
                shutil.rmtree(directory)
    except ValueError:
        logger.exception("Unsafe task storage encountered during deletion.")
        raise TaskDeletionBlocked(
            "Task storage could not be safely removed. Contact support."
        ) from None
    except OSError:
        logger.exception("Unable to remove task storage.")
        raise TaskDeletionUnavailable(
            "Deletion could not finish. Some files may have been removed. "
            "Please retry."
        ) from None

    # Delete the record only after both task directories are gone. The
    # repository again requires the verified owner and a finished status.
    return delete_completed_task_record(
        workspace.task_id, user_id=workspace.user_id
    )
