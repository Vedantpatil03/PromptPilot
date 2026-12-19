"""Safe Automation Agent implementation."""

import json
import re

from pathlib import Path, PureWindowsPath

from app.integrations.groq_client import generate_response
from app.core.task_workspace import TaskWorkspace, confined_path

from app.agents.automation_agent.prompts import (
    AUTOMATION_SYSTEM_PROMPT,
)


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

BACKEND_DIR = Path(__file__).resolve().parents[3]

ALLOWED_DIRECTORIES = {
    "uploads": (BACKEND_DIR / "uploads").resolve(),
    "outputs": (BACKEND_DIR / "outputs").resolve(),
}

SUPPORTED_ACTIONS = {
    "create_folder",
    "create_text_file",
    "list_files",
    "check_file_exists",
}

MAX_CONTENT_BYTES = 1024 * 1024

MAX_LIST_ITEMS = 1000

MAX_TARGET_LENGTH = 240

MAX_TASK_LENGTH = 10000

ALLOWED_FILE_EXTENSIONS = {
    ".txt",
    ".pdf",
    ".csv",
    ".xlsx",
    ".xls",
    ".png",
    ".jpg",
    ".jpeg",
    ".docx",
}

WINDOWS_RESERVED_NAMES = {
    "CON",
    "PRN",
    "AUX",
    "NUL",
    "CONIN$",
    "CONOUT$",
    *{f"COM{i}" for i in range(1, 10)},
    *{f"LPT{i}" for i in range(1, 10)},
}


# --------------------------------------------------
# 1. VALIDATE RELATIVE TARGET
# --------------------------------------------------

def validate_target(name: str, allow_empty: bool = False):
    """Validate a relative file or folder target."""

    if not isinstance(name, str):

        raise ValueError(
            "Target must be a string."
        )

    if not name:

        if allow_empty:

            return ""

        raise ValueError(
            "File or folder name cannot be empty."
        )

    if name != name.strip():

        raise ValueError(
            "Target cannot contain leading or trailing spaces."
        )

    if len(name) > MAX_TARGET_LENGTH:

        raise ValueError(
            "Target path is too long."
        )

    windows_path = PureWindowsPath(name)

    if (
        windows_path.is_absolute()
        or windows_path.drive
        or windows_path.root
        or Path(name).is_absolute()
    ):

        raise ValueError(
            "Absolute paths are not permitted."
        )

    normalized_name = name.replace("\\", "/")

    path_parts = normalized_name.split("/")

    for part in path_parts:

        if part in {"", ".", ".."}:

            raise ValueError(
                "Invalid path or directory traversal detected."
            )

        if part.startswith("."):

            raise ValueError(
                "Hidden files and folders are not permitted."
            )

        if part.endswith((" ", ".")):

            raise ValueError(
                "Invalid trailing space or period."
            )

        if re.search(r'[<>:"|?*\x00-\x1f]', part):

            raise ValueError(
                "Target contains invalid characters."
            )

        base_name = part.split(".")[0].upper()

        if base_name in WINDOWS_RESERVED_NAMES:

            raise ValueError(
                "Reserved Windows file name is not permitted."
            )

    return normalized_name


# --------------------------------------------------
# 2. SAFE PATH RESOLUTION
# --------------------------------------------------

def get_safe_path(
    directory: str,
    name: str = "",
    *,
    workspace: TaskWorkspace | None = None,
) -> Path:

    """Restrict access to permitted directories."""

    if directory not in ALLOWED_DIRECTORIES:

        raise ValueError(
            "Access to this directory is not permitted."
        )

    if workspace is not None:
        base_path = workspace.directory(directory)
        safe_name = validate_target(name, allow_empty=True)
        return confined_path(base_path, base_path / safe_name, allow_root=True)

    base_path = ALLOWED_DIRECTORIES[directory]

    expected_base = BACKEND_DIR / directory

    if expected_base.resolve() != base_path:

        raise ValueError(
            "The permitted directory has changed."
        )

    if base_path != expected_base.absolute():

        raise ValueError(
            "Redirected base directories are not permitted."
        )

    safe_name = validate_target(
        name,
        allow_empty=True,
    )

    target_path = base_path

    if safe_name:

        for part in safe_name.split("/"):

            target_path = target_path / part

            if target_path.is_symlink():

                raise ValueError(
                    "Symbolic links are not permitted."
                )

    resolved_path = target_path.resolve()

    if not resolved_path.is_relative_to(base_path):

        raise ValueError(
            "Access outside the permitted directory is blocked."
        )

    if resolved_path != target_path:

        raise ValueError(
            "Redirected paths are not permitted."
        )

    return resolved_path


# --------------------------------------------------
# 3. CREATE FOLDER
# --------------------------------------------------

def create_folder(
    directory: str,
    folder_name: str,
    *,
    workspace: TaskWorkspace | None = None,
) -> str:

    """Create a folder inside an allowed directory."""

    folder_name = validate_target(folder_name)

    folder_path = get_safe_path(
        directory,
        folder_name,
        workspace=workspace,
    )

    if folder_path.exists():

        raise FileExistsError(
            "Folder or target already exists."
        )

    folder_path.mkdir(
        parents=True,
        exist_ok=False,
    )

    return (
        f"Folder created successfully: {folder_path}"
    )


# --------------------------------------------------
# 4. CREATE TEXT FILE
# --------------------------------------------------

def create_text_file(
    directory: str,
    file_name: str,
    content: str,
    *,
    workspace: TaskWorkspace | None = None,
) -> str:

    """Create a new text file without overwriting."""

    file_name = validate_target(file_name)

    if Path(file_name).suffix.lower() != ".txt":

        raise ValueError(
            "Only .txt file creation is supported."
        )

    if not isinstance(content, str):

        raise ValueError(
            "File content must be a string."
        )

    # Empty or whitespace-only files cannot be valid downloadable
    # deliverables. Reject them before creating any file.
    if not content.strip():
        raise ValueError("Text file content cannot be empty.")

    content_size = len(
        content.encode("utf-8")
    )

    if content_size > MAX_CONTENT_BYTES:

        raise ValueError(
            "Text content exceeds the 1 MB limit."
        )

    file_path = get_safe_path(
        directory,
        file_name,
        workspace=workspace,
    )

    if file_path.exists():

        raise FileExistsError(
            "File already exists. Overwriting is disabled."
        )

    file_path.parent.mkdir(
        parents=True,
        exist_ok=True,
    )

    # Exclusive creation prevents accidental overwriting.

    with file_path.open(
        "x",
        encoding="utf-8",
    ) as file:

        file.write(content)

    return (
        f"Text file created successfully: {file_path}"
    )


# --------------------------------------------------
# 5. LIST FILES
# --------------------------------------------------

def list_files(
    directory: str,
    folder_name: str = "",
    *,
    workspace: TaskWorkspace | None = None,
) -> list:

    """List permitted files and folders."""

    folder_path = get_safe_path(
        directory,
        folder_name,
        workspace=workspace,
    )

    if not folder_path.exists():

        raise FileNotFoundError(
            "Requested directory does not exist."
        )

    if not folder_path.is_dir():

        raise ValueError(
            "Requested target is not a directory."
        )

    items = []

    for item in folder_path.iterdir():

        if (
            item.name.startswith(".")
            or item.is_symlink()
        ):

            continue

        try:

            relative_name = item.relative_to(
                workspace.directory(directory) if workspace else ALLOWED_DIRECTORIES[directory]
            ).as_posix()

            get_safe_path(
                directory,
                relative_name,
                workspace=workspace,
            )

        except (ValueError, OSError):

            continue

        if item.is_dir():

            items.append(item.name)

        elif (
            item.is_file()
            and item.suffix.lower()
            in ALLOWED_FILE_EXTENSIONS
        ):

            items.append(item.name)

        if len(items) > MAX_LIST_ITEMS:

            raise ValueError(
                "Directory contains too many items."
            )

    return sorted(
        items,
        key=str.lower,
    )


# --------------------------------------------------
# 6. CHECK FILE EXISTENCE
# --------------------------------------------------

def check_file_exists(
    directory: str,
    file_name: str,
    *,
    workspace: TaskWorkspace | None = None,
) -> bool:

    """Check whether a permitted file exists."""

    file_name = validate_target(file_name)

    if (
        Path(file_name).suffix.lower()
        not in ALLOWED_FILE_EXTENSIONS
    ):

        raise ValueError(
            "This file type is not permitted."
        )

    file_path = get_safe_path(
        directory,
        file_name,
        workspace=workspace,
    )

    return file_path.is_file()


# --------------------------------------------------
# 7. PARSE AI-GENERATED JSON
# --------------------------------------------------

def parse_automation_response(response: str) -> dict:

    """Parse and validate the LLM response."""

    if (
        not isinstance(response, str)
        or not response.strip()
    ):

        raise ValueError(
            "Automation Agent returned an empty response."
        )

    cleaned_response = response.strip()

    # Handle accidental Markdown code fences.

    if cleaned_response.startswith("```"):

        lines = cleaned_response.splitlines()

        if (
            len(lines) < 3
            or lines[-1].strip() != "```"
        ):

            raise ValueError(
                "Invalid automation response format."
            )

        cleaned_response = "\n".join(
            lines[1:-1]
        ).strip()

    try:

        result = json.loads(
            cleaned_response
        )

    except json.JSONDecodeError as error:

        raise ValueError(
            "Automation Agent returned invalid JSON."
        ) from error

    if not isinstance(result, dict):

        raise ValueError(
            "Automation response must be a JSON object."
        )

    required_fields = {
        "action",
        "directory",
        "target",
        "content",
        "use_previous_content",
        "message",
    }

    if set(result.keys()) != required_fields:

        raise ValueError(
            "Automation response contains invalid fields."
        )

    string_fields = [
        "action",
        "directory",
        "target",
        "content",
        "message",
    ]

    for field in string_fields:

        if not isinstance(
            result[field],
            str,
        ):

            raise ValueError(
                f"Invalid value for field: {field}"
            )

    if not isinstance(
        result["use_previous_content"],
        bool,
    ):

        raise ValueError(
            "use_previous_content must be a boolean."
        )

    return result


# --------------------------------------------------
# 8. GENERATE AUTOMATION ACTION
# --------------------------------------------------

def generate_automation_action(
    task: str,
    *,
    previous_content_available: bool = False,
) -> dict:

    """Use Groq to understand an automation task."""

    if (
        not isinstance(task, str)
        or not task.strip()
    ):

        raise ValueError(
            "Automation task cannot be empty."
        )

    if len(task) > MAX_TASK_LENGTH:

        raise ValueError(
            "Automation task is too long."
        )

    print(
        "[AUTOMATION AGENT] Identifying requested action..."
    )

    prompt = f"""
{AUTOMATION_SYSTEM_PROMPT}

USER AUTOMATION TASK:

{task}

WORKFLOW CONTEXT:
Previous agent content is available: {"yes" if previous_content_available else "no"}.
For a create_text_file request to save the prepared text, previous output,
generated findings, or report from an earlier step, set use_previous_content
to true and content to an empty string. The executor supplies the real text.
If the task provides explicit literal text to write, set use_previous_content
to false and preserve that literal text exactly. Do not invent previous
content or request empty text files.

Return only the required JSON object.
"""

    response = generate_response(prompt)

    action_data = parse_automation_response(
        response
    )

    print(
        "[AUTOMATION AGENT] Action identified:"
        f" {action_data['action']}"
    )

    return action_data


# --------------------------------------------------
# 9. EXECUTE AUTOMATION TASK
# --------------------------------------------------

def execute_automation_task(
    task: str,
    previous_content: str = "",
    *,
    workspace: TaskWorkspace | None = None,
) -> dict:

    """
    Understand and execute a supported automation task.

    previous_content contains actual output generated
    by previous agents in the workflow.
    """

    print(
        "\n[AUTOMATION AGENT] Starting automation..."
    )

    if not isinstance(previous_content, str):

        raise ValueError(
            "Previous content must be a string."
        )

    action_data = generate_automation_action(
        task,
        previous_content_available=bool(previous_content.strip()),
    )

    action = action_data["action"]

    directory = action_data["directory"]

    target = action_data["target"]

    content = action_data["content"]

    use_previous_content = action_data[
        "use_previous_content"
    ]

    # ----------------------------------------------
    # VALIDATE REQUESTED ACTION
    # ----------------------------------------------

    if action == "unsupported":

        raise ValueError(
            action_data["message"]
            or "Unsupported or unclear automation request."
        )

    if action not in SUPPORTED_ACTIONS:

        raise ValueError(
            "Requested automation action is not supported."
        )

    if directory not in ALLOWED_DIRECTORIES:

        raise ValueError(
            "Requested directory is not permitted."
        )

    # Creation operations are restricted to outputs.

    if (
        action in {
            "create_folder",
            "create_text_file",
        }
        and directory != "outputs"
    ):

        raise ValueError(
            "Creation operations are only allowed "
            "inside the outputs directory."
        )

    if (
        use_previous_content
        and action != "create_text_file"
    ):

        raise ValueError(
            "Previous content can only be used "
            "for text file creation."
        )

    target = validate_target(
        target,
        allow_empty=(action == "list_files"),
    )

    target_path = get_safe_path(
        directory,
        target,
        workspace=workspace,
    )

    print(
        "[AUTOMATION AGENT] Safety validation completed."
    )

    result = {
        "success": True,
        "automation_type": action,
        "action": action,
        "directory": directory,
        "target": target,
        "used_previous_content": False,
    }

    # ----------------------------------------------
    # CREATE FOLDER
    # ----------------------------------------------

    if action == "create_folder":

        message = create_folder(
            directory=directory,
            folder_name=target,
            workspace=workspace,
        )

        result.update({
            "folder_path": str(target_path),
            "message": message,
        })

    # ----------------------------------------------
    # CREATE TEXT FILE
    # ----------------------------------------------

    elif action == "create_text_file":

        # The classifier sometimes omits the flag for a dependent
        # action and returns empty content. Recover using the real
        # previous step's text, but never replace explicit nonempty
        # literal text unless the action explicitly requests it.
        if not use_previous_content and not content.strip() and previous_content.strip():
            use_previous_content = True

        if use_previous_content:
            if not previous_content.strip():
                raise ValueError("No previously generated content is available to save.")
            content = previous_content

        # create_text_file rejects blank content before touching storage.
        message = create_text_file(
            directory=directory,
            file_name=target,
            content=content,
            workspace=workspace,
        )

        result.update({
            "file_name": target_path.name,

            "file_path": str(target_path),

            "relative_path": target,

            "file_size_bytes": (
                target_path.stat().st_size
            ),

            "used_previous_content": (
                use_previous_content
            ),

            "message": message,
        })

    # ----------------------------------------------
    # LIST FILES
    # ----------------------------------------------

    elif action == "list_files":

        items = list_files(
            directory=directory,
            folder_name=target,
            workspace=workspace,
        )

        result.update({
            "items": items,

            "total_items": len(items),

            "folder_path": str(target_path),

            "message": (
                f"Found {len(items)} files and folders."
            ),
        })

    # ----------------------------------------------
    # CHECK FILE EXISTENCE
    # ----------------------------------------------

    elif action == "check_file_exists":

        exists = check_file_exists(
            directory=directory,
            file_name=target,
            workspace=workspace,
        )

        result.update({
            "file_name": target_path.name,

            "exists": exists,

            "message": (
                "File exists."
                if exists
                else "File does not exist."
            ),
        })

    print(
        "[AUTOMATION AGENT] "
        "Automation task completed successfully."
    )

    return result
