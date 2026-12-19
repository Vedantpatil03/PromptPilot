"""Trusted per-account and per-task filesystem scope.

The API constructs this scope from the authenticated user's canonical ID and
a server-generated task ID. Neither is taken from an agent-generated action.
"""

from dataclasses import dataclass
from pathlib import Path
import re
import stat
from uuid import UUID

BACKEND_DIR = Path(__file__).resolve().parents[2]
UPLOAD_ROOT = BACKEND_DIR / "uploads"
OUTPUT_ROOT = BACKEND_DIR / "outputs"
_TASK_ID_PATTERN = re.compile(r"[0-9a-f]{32}")


def validate_owner_id(user_id: str) -> str:
    if not isinstance(user_id, str):
        raise ValueError("Invalid account identifier.")
    try:
        canonical = str(UUID(user_id))
    except (ValueError, AttributeError):
        raise ValueError("Invalid account identifier.") from None
    if canonical != user_id:
        raise ValueError("Invalid account identifier.")
    return canonical


def validate_workspace_task_id(task_id: str) -> str:
    if not isinstance(task_id, str) or not _TASK_ID_PATTERN.fullmatch(task_id):
        raise ValueError("Invalid task identifier.")
    return task_id


def reject_redirect(path: Path) -> None:
    """Reject symlinks, junctions/reparse points, and redirected paths."""
    if path.is_symlink():
        raise ValueError("Redirected storage paths are not permitted.")
    try:
        info = path.lstat()
    except FileNotFoundError:
        info = None
    if info is not None and getattr(info, "st_file_attributes", 0) & getattr(
        stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0
    ):
        raise ValueError("Redirected storage paths are not permitted.")
    if path.resolve() != path:
        raise ValueError("Redirected storage paths are not permitted.")


def require_directory(path: Path) -> Path:
    reject_redirect(path)
    if not path.is_dir():
        raise ValueError("Storage directory is unavailable.")
    return path


def confined_path(root: Path, candidate: Path, *, allow_root: bool = False) -> Path:
    """Validate lexical containment and every existing path component."""
    root = require_directory(root)
    candidate = Path(candidate)

    if (
        not candidate.is_absolute()
        or ".." in candidate.parts
        or not candidate.is_relative_to(root)
        or (candidate == root and not allow_root)
    ):
        raise ValueError("Path is outside the task workspace.")

    current = root
    for part in candidate.relative_to(root).parts:
        current = current / part
        reject_redirect(current)

    return candidate


@dataclass(frozen=True)
class TaskWorkspace:
    user_id: str
    task_id: str

    def __post_init__(self):
        validate_owner_id(self.user_id)
        validate_workspace_task_id(self.task_id)

    @property
    def upload_dir(self) -> Path:
        return UPLOAD_ROOT / self.user_id / self.task_id

    @property
    def output_dir(self) -> Path:
        return OUTPUT_ROOT / self.user_id / self.task_id

    def create(self) -> None:
        """Create new, non-reused task directories under trusted roots."""
        for root in (UPLOAD_ROOT, OUTPUT_ROOT):
            reject_redirect(root)
            root.mkdir(exist_ok=True)
            require_directory(root)

            account_dir = root / self.user_id
            reject_redirect(account_dir)
            account_dir.mkdir(exist_ok=True)
            require_directory(account_dir)

            task_dir = account_dir / self.task_id
            reject_redirect(task_dir)
            task_dir.mkdir(exist_ok=False)
            require_directory(task_dir)

    def directory(self, kind: str) -> Path:
        if kind == "uploads":
            root, scoped = UPLOAD_ROOT, self.upload_dir
        elif kind == "outputs":
            root, scoped = OUTPUT_ROOT, self.output_dir
        else:
            raise ValueError("Unsupported workspace directory.")
        confined_path(root, scoped)
        return require_directory(scoped)

    def input_file(self, path: str | Path) -> Path:
        candidate = confined_path(self.directory("uploads"), Path(path))
        if not candidate.is_file():
            raise FileNotFoundError("Uploaded file is unavailable.")
        return candidate

    def output_path(self, path: str | Path) -> Path:
        return confined_path(self.directory("outputs"), Path(path))
