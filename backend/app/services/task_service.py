"""Task execution service for PromptPilot."""

import logging
import math
import re

from datetime import datetime
from pathlib import Path
from time import perf_counter
from typing import Optional
from urllib.parse import quote
from uuid import uuid4

from fastapi import UploadFile, HTTPException

from app.orchestrator.graph import run_planning_workflow

from app.agents.planning_agent.agent import (
    requires_pdf_generation,
    requires_chart_generation,
)

from app.services.file_service import (
    save_uploaded_file,
    BACKEND_DIR,
    UPLOADS_DIR,
    OUTPUTS_DIR,
)

from app.schemas.task_schema import (
    TaskRequest,
    TaskResponse,
    PlannedStep,
    AgentExecutionResult,
    GeneratedFile,
    ExecutionSummary,
)

from app.database.models.task_model import get_utc_now
from app.core.task_workspace import TaskWorkspace, confined_path


logger = logging.getLogger(__name__)


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

ALLOWED_OUTPUT_EXTENSIONS = {
    ".pdf",
    ".txt",
    ".png",
    ".jpg",
    ".jpeg",
    ".csv",
    ".xlsx",
    ".docx",
}

CHART_EXTENSIONS = {
    ".png",
    ".jpg",
    ".jpeg",
}

VALID_WORKFLOW_STATUSES = {
    "completed",
    "partially_completed",
    "partially_failed",
    "failed",
}

VALID_EXECUTION_STATUSES = {
    "completed",
    "failed",
    "pending",
}

VALID_AGENTS = {
    "research",
    "document",
    "content",
    "data_analysis",
    "automation",
}


# --------------------------------------------------
# 1. VALIDATE USER PROMPT
# --------------------------------------------------

def validate_prompt(prompt: str) -> str:

    if not isinstance(prompt, str):
        raise HTTPException(
            status_code=422,
            detail="Prompt must be a string.",
        )

    prompt = prompt.strip()

    if not prompt:
        raise HTTPException(
            status_code=422,
            detail="Prompt cannot be empty.",
        )

    if len(prompt) > 10000:
        raise HTTPException(
            status_code=422,
            detail="Prompt cannot exceed 10000 characters.",
        )

    return TaskRequest(prompt=prompt).prompt


# --------------------------------------------------
# 2. REMOVE INTERNAL STORAGE PATHS FROM TEXT
# --------------------------------------------------

def sanitize_text(value: str):

    if not isinstance(value, str):
        return value

    replacements = [
        (UPLOADS_DIR, "uploads"),
        (OUTPUTS_DIR, "outputs"),
        (BACKEND_DIR, "backend"),
    ]

    for directory, label in replacements:

        path_variants = {
            str(directory),
            directory.as_posix(),
            str(directory).replace("\\", "\\\\"),
        }

        for path_variant in sorted(
            path_variants,
            key=len,
            reverse=True,
        ):

            value = value.replace(
                path_variant,
                label,
            )

    return value


# --------------------------------------------------
# 3. SANITIZE STRUCTURED AGENT OUTPUT
# --------------------------------------------------

def sanitize_output(value):

    excluded_fields = {
        "file_path",
        "chart_path",
        "folder_path",
        "absolute_path",
        "retrieved_information",
        "stored_filename",
        "api_key",
        "token",
        "password",
        "mongodb_uri",
        "traceback",
        "error",
    }

    if isinstance(value, dict):

        return {
            str(key): sanitize_output(item)
            for key, item in value.items()
            if str(key).lower() not in excluded_fields
        }

    if isinstance(value, (list, tuple)):

        return [
            sanitize_output(item)
            for item in value
        ]

    if isinstance(value, str):
        return sanitize_text(value)

    if isinstance(value, float):
        return value if math.isfinite(value) else None

    if value is None or isinstance(value, (bool, int)):
        return value

    if isinstance(value, Path):
        return value.name

    # Convert NumPy scalar values.

    if hasattr(value, "item"):

        try:
            return sanitize_output(value.item())

        except (ValueError, TypeError):
            return None

    return None


# --------------------------------------------------
# 4. VALIDATE BASIC FILE SIGNATURE
# --------------------------------------------------

def validate_file_signature(file_path: Path) -> bool:

    try:

        if file_path.stat().st_size <= 0:
            return False

        extension = file_path.suffix.lower()

        with file_path.open("rb") as file:
            header = file.read(8)

        if extension == ".pdf":
            return header.startswith(b"%PDF-")

        if extension == ".png":
            return header == b"\x89PNG\r\n\x1a\n"

        if extension in {".jpg", ".jpeg"}:
            return header.startswith(b"\xff\xd8\xff")

        if extension in {".xlsx", ".docx"}:
            return header.startswith(b"PK\x03\x04")

        return True

    except OSError:
        return False


# --------------------------------------------------
# 5. VALIDATE GENERATED OUTPUT FILE
# --------------------------------------------------

def resolve_generated_file(file_path, *, workspace: TaskWorkspace | None = None):

    if not isinstance(file_path, (str, Path)):
        return None

    if not str(file_path).strip():
        return None

    try:

        candidate = Path(file_path)

        if not candidate.is_absolute():
            candidate = BACKEND_DIR / candidate

        output_root = workspace.directory("outputs") if workspace else OUTPUTS_DIR

        if output_root.resolve() != output_root:
            return None

        if workspace is not None:
            confined_path(output_root, candidate)

        # Ensure the original path is inside outputs.

        if not candidate.is_relative_to(output_root):
            return None

        relative_path = candidate.relative_to(output_root)

        if any(
            part in {".", ".."}
            for part in relative_path.parts
        ):
            return None

        # Reject symbolic links in the output path.

        current_path = output_root

        for part in relative_path.parts:

            current_path = current_path / part

            if current_path.is_symlink():
                return None

        resolved_candidate = candidate.resolve()

        if resolved_candidate != candidate:
            return None

        if not resolved_candidate.is_relative_to(output_root):
            return None

        if not resolved_candidate.is_file():
            return None

        if (
            resolved_candidate.suffix.lower()
            not in ALLOWED_OUTPUT_EXTENSIONS
        ):
            return None

        if not validate_file_signature(resolved_candidate):
            return None

        return resolved_candidate

    except (OSError, ValueError, RuntimeError):
        return None


# --------------------------------------------------
# 6. COLLECT GENERATED FILES
# --------------------------------------------------

def build_download_url(file: Path, workspace: TaskWorkspace | None = None) -> str:
    output_root = workspace.directory("outputs") if workspace else OUTPUTS_DIR.resolve()
    relative_path = file.relative_to(output_root).as_posix()
    prefix = f"{workspace.task_id}/" if workspace else ""
    return "/api/v1/files/download/" + prefix + quote(relative_path, safe="/")


def collect_generated_files(execution_results, *, workspace: TaskWorkspace | None = None):

    generated_files = []
    seen_paths = set()

    for result in execution_results:

        if not isinstance(result, dict):
            continue

        if result.get("execution_status") != "completed":
            continue

        output = result.get("output", {})

        if not isinstance(output, dict):
            continue

        if output.get("success") is False:
            continue

        candidates = []

        # PDF reports generated by Document Agent.

        if output.get("document_type") == "pdf_report":
            candidates.append(output.get("file_path"))

        # Text files generated by Automation Agent.

        if output.get("action") == "create_text_file":
            candidates.append(output.get("file_path"))

        # Charts generated by Data Analysis Agent.

        if output.get("chart_path"):
            candidates.append(output["chart_path"])

        for candidate in candidates:

            file = resolve_generated_file(candidate, workspace=workspace)

            if file is None:
                continue

            if file in seen_paths:
                continue

            try:

                file_size = file.stat().st_size

                if file_size <= 0:
                    continue

                generated_files.append(
                    GeneratedFile(
                        file_name=file.name,
                        file_type=file.suffix.lower().lstrip("."),
                        file_size_bytes=file_size,
                        download_url=build_download_url(file, workspace),
                    )
                )

                seen_paths.add(file)

            except (OSError, ValueError):

                logger.warning(
                    "Unable to collect generated file."
                )

    return generated_files


# --------------------------------------------------
# 7. PROCESS EXECUTION PLAN
# --------------------------------------------------

def process_execution_plan(workflow_result):

    planned_steps = []

    steps = workflow_result.get(
        "execution_steps",
        [],
    )

    if not isinstance(steps, list):

        raise RuntimeError(
            "Invalid workflow execution plan."
        )

    for step in steps:

        if not isinstance(step, dict):

            raise RuntimeError(
                "Invalid planned execution step."
            )

        agent = step.get("agent", "")
        task = step.get("task", "")

        if agent not in VALID_AGENTS:

            raise RuntimeError(
                "Invalid agent in execution plan."
            )

        if not isinstance(task, str) or not task.strip():

            raise RuntimeError(
                "Invalid task in execution plan."
            )

        planned_steps.append(
            PlannedStep(
                agent=agent,
                task=sanitize_text(task),
            )
        )

    return planned_steps


# --------------------------------------------------
# 8. PROCESS INDIVIDUAL AGENT RESULTS
# --------------------------------------------------

def process_execution_results(execution_results):

    processed_results = []

    for index, result in enumerate(
        execution_results,
        start=1,
    ):

        if not isinstance(result, dict):

            raise RuntimeError(
                "Invalid agent execution result."
            )

        status = result.get(
            "execution_status",
            "failed",
        )

        if status not in VALID_EXECUTION_STATUSES:
            status = "failed"

        output = result.get("output")

        if (
            status == "completed"
            and isinstance(output, dict)
            and output.get("success") is False
        ):
            status = "failed"

        if isinstance(output, dict):
            output = sanitize_output(output)

        else:
            output = None

        agent = result.get("agent", "unknown")

        if agent not in VALID_AGENTS:
            agent = "unknown"
            status = "failed"

        error_message = None

        if status == "failed":

            error_message = (
                f"The {agent} agent could not complete "
                "the requested step."
            )

        message = result.get("message")

        if isinstance(message, str):
            message = sanitize_text(message)

        else:
            message = None

        processed_results.append(
            AgentExecutionResult(
                step_number=result.get(
                    "step_number",
                    index,
                ),
                agent=agent,
                task=sanitize_text(
                    str(result.get("task", ""))
                ),
                execution_status=status,
                output=output,
                error=error_message,
                message=message,
            )
        )

    return processed_results


# --------------------------------------------------
# 9. VALIDATE EXECUTION PLAN COVERAGE
# --------------------------------------------------

def validate_execution_coverage(
    execution_plan,
    execution_results,
):

    validation_errors = []

    if not execution_plan:

        validation_errors.append(
            "No valid execution plan was generated."
        )

        return validation_errors

    planned_count = len(execution_plan)

    if len(execution_results) != planned_count:

        validation_errors.append(
            "The number of execution results does not "
            "match the number of planned steps."
        )

    seen_steps = set()

    for result in execution_results:

        step_number = result.step_number

        if step_number in seen_steps:

            validation_errors.append(
                f"Duplicate execution result for step "
                f"{step_number}."
            )

            continue

        seen_steps.add(step_number)

        if not 1 <= step_number <= planned_count:

            validation_errors.append(
                "An unexpected execution step was returned."
            )

            continue

        planned_step = execution_plan[step_number - 1]

        if result.agent != planned_step.agent:

            validation_errors.append(
                f"Agent mismatch in execution step "
                f"{step_number}."
            )

        if result.task != planned_step.task:

            validation_errors.append(
                f"Task mismatch in execution step "
                f"{step_number}."
            )

    expected_steps = set(
        range(1, planned_count + 1)
    )

    missing_steps = expected_steps - seen_steps

    for step_number in sorted(missing_steps):

        validation_errors.append(
            f"Execution result for planned step "
            f"{step_number} is missing."
        )

    return validation_errors


# --------------------------------------------------
# 10. BUILD EXECUTION SUMMARY
# --------------------------------------------------

def build_execution_summary(
    execution_results,
    planned_count=0,
):

    completed = sum(
        1
        for result in execution_results
        if result.execution_status == "completed"
    )

    failed = sum(
        1
        for result in execution_results
        if result.execution_status == "failed"
    )

    pending = sum(
        1
        for result in execution_results
        if result.execution_status == "pending"
    )

    returned_step_numbers = {
        result.step_number
        for result in execution_results
    }

    expected_step_numbers = set(
        range(1, planned_count + 1)
    )

    missing_steps = (
        expected_step_numbers
        - returned_step_numbers
    )

    pending += len(missing_steps)

    return ExecutionSummary(
        total_steps=completed + failed + pending,
        completed_steps=completed,
        failed_steps=failed,
        pending_steps=pending,
    )


# --------------------------------------------------
# 11. DETECT CHART EMBEDDING REQUIREMENT
# --------------------------------------------------

def requires_chart_embedding(prompt: str) -> bool:

    if not isinstance(prompt, str):
        return False

    text = prompt.lower().strip()

    if not requires_pdf_generation(text):
        return False

    if not requires_chart_generation(text):
        return False

    # Recognize common negative embedding instructions.

    negative_patterns = [
        r"\bwithout\s+(?:an?\s+|the\s+)?chart\b",

        r"\b(?:do not|don't|never)\s+"
        r"(?:embed|include|insert)\b[^.;\n]{0,80}"
        r"\bchart\b",
    ]

    if any(
        re.search(pattern, text)
        for pattern in negative_patterns
    ):
        return False

    embedding_patterns = [
        r"\b(?:embed|include|contain|insert|incorporate)"
        r"\w*\b[^.;\n]{0,150}"
        r"\b(?:charts?|bar graphs?|visualizations?|"
        r"visualisations?)\b",

        r"\b(?:pdf|report)\b[^.;\n]{0,100}"
        r"\bwith\b[^.;\n]{0,80}"
        r"\b(?:charts?|bar graphs?)\b",

        r"\b(?:charts?|bar graphs?)\b[^.;\n]{0,100}"
        r"\b(?:inside|within|in)\b[^.;\n]{0,50}"
        r"\b(?:pdf|report)\b",
    ]

    return any(
        re.search(pattern, text)
        for pattern in embedding_patterns
    )


# --------------------------------------------------
# 12. VALIDATE REQUESTED DELIVERABLES
# --------------------------------------------------

def validate_final_deliverables(
    prompt,
    raw_results,
    generated_files,
    *,
    workspace: TaskWorkspace | None = None,
):

    validation_errors = []

    pdf_required = requires_pdf_generation(prompt)

    chart_required = requires_chart_generation(prompt)

    embedding_required = requires_chart_embedding(prompt)

    print(
        f"[DELIVERABLE VALIDATION] "
        f"PDF required: {pdf_required}"
    )

    print(
        f"[DELIVERABLE VALIDATION] "
        f"Chart required: {chart_required}"
    )

    print(
        f"[DELIVERABLE VALIDATION] "
        f"Chart embedding required: {embedding_required}"
    )

    valid_pdf_paths = set()
    valid_chart_paths = set()

    completed_pdf_outputs = []

    for result in raw_results:

        if not isinstance(result, dict):
            continue

        if result.get("execution_status") != "completed":
            continue

        output = result.get("output")

        if not isinstance(output, dict):
            continue

        if output.get("success") is not True:
            continue

        agent = result.get("agent")

        # Verify actual PDF outputs.

        if (
            agent == "document"
            and output.get("document_type") == "pdf_report"
        ):

            pdf_path = resolve_generated_file(
                output.get("file_path"), workspace=workspace
            )

            if (
                pdf_path is not None
                and pdf_path.suffix.lower() == ".pdf"
            ):

                valid_pdf_paths.add(pdf_path)

                completed_pdf_outputs.append(output)

            else:

                validation_errors.append(
                    "The Document Agent reported a PDF "
                    "that is missing or invalid."
                )

        # Verify actual chart outputs.

        if (
            agent == "data_analysis"
            and output.get("chart_path")
        ):

            chart_path = resolve_generated_file(
                output.get("chart_path"), workspace=workspace
            )

            if (
                chart_path is not None
                and chart_path.suffix.lower()
                in CHART_EXTENSIONS
            ):

                valid_chart_paths.add(chart_path)

            else:

                validation_errors.append(
                    "The Data Analysis Agent reported a "
                    "chart that is missing or invalid."
                )

        # Verify reported text-file creation.

        if (
            agent == "automation"
            and output.get("action") == "create_text_file"
        ):

            text_path = resolve_generated_file(
                output.get("file_path"), workspace=workspace
            )

            if (
                text_path is None
                or text_path.suffix.lower() != ".txt"
            ):

                validation_errors.append(
                    "The Automation Agent reported a "
                    "text file that is missing or invalid."
                )

    available_download_urls = {
        file.download_url
        for file in generated_files
    }

    def has_download(path):

        download_url = build_download_url(path, workspace)

        return download_url in available_download_urls

    pdf_available = any(
        has_download(path)
        for path in valid_pdf_paths
    )

    chart_available = any(
        has_download(path)
        for path in valid_chart_paths
    )

    if pdf_required and not pdf_available:

        validation_errors.append(
            "The requested PDF report was not generated "
            "or is unavailable for download."
        )

    if chart_required and not chart_available:

        validation_errors.append(
            "The requested chart was not generated "
            "or is unavailable for download."
        )

    # Check embedding metadata and associated files.

    if embedding_required:

        embedded_chart_verified = False

        for output in completed_pdf_outputs:

            if output.get("chart_embedded") is not True:
                continue

            pdf_path = resolve_generated_file(
                output.get("file_path"), workspace=workspace
            )

            chart_path = resolve_generated_file(
                output.get("chart_path"), workspace=workspace
            )

            if (
                pdf_path is not None
                and pdf_path in valid_pdf_paths
                and chart_path is not None
                and chart_path in valid_chart_paths
                and has_download(pdf_path)
                and has_download(chart_path)
            ):

                embedded_chart_verified = True
                break

        if not embedded_chart_verified:

            validation_errors.append(
                "The requested chart embedding could "
                "not be confirmed from the generated "
                "PDF and chart metadata."
            )

    # Remove duplicate validation messages.

    validation_errors = list(
        dict.fromkeys(validation_errors)
    )

    print(
        f"[DELIVERABLE VALIDATION] "
        f"Valid PDF files: {len(valid_pdf_paths)}"
    )

    print(
        f"[DELIVERABLE VALIDATION] "
        f"Valid chart files: {len(valid_chart_paths)}"
    )

    if validation_errors:

        print(
            "[DELIVERABLE VALIDATION] "
            "Validation failed."
        )

        for error in validation_errors:

            print(
                f"[DELIVERABLE VALIDATION] {error}"
            )

    else:

        print(
            "[DELIVERABLE VALIDATION] "
            "All checked deliverable requirements satisfied."
        )

    return validation_errors


# --------------------------------------------------
# 13. DETERMINE FINAL WORKFLOW STATUS
# --------------------------------------------------

def determine_workflow_status(
    workflow_result,
    summary,
    validation_errors=None,
):

    validation_errors = validation_errors or []

    status = workflow_result.get(
        "status",
        "failed",
    )

    if status not in VALID_WORKFLOW_STATUSES:
        return "failed"

    if summary.total_steps == 0:
        return "failed"

    # Validation failures must prevent success.

    if validation_errors:

        if summary.completed_steps > 0:
            return "partially_failed"

        return "failed"

    if summary.failed_steps > 0:

        if summary.completed_steps == 0:
            return "failed"

        return "partially_failed"

    if summary.pending_steps > 0:
        return "partially_completed"

    if (
        status == "completed"
        and summary.completed_steps == summary.total_steps
    ):
        return "completed"

    return status


# --------------------------------------------------
# 14. COLLECT FINAL GENERATED CONTENT
# --------------------------------------------------

def collect_final_content(execution_results):

    for result in reversed(execution_results):

        if result.execution_status != "completed":
            continue

        output = result.output

        if not isinstance(output, dict):
            continue

        preferred_fields = [
            "report_content",
            "research_report",
            "summary",
            "answer",
            "text",
        ]

        for field in preferred_fields:

            content = output.get(field)

            if isinstance(content, str) and content.strip():

                return sanitize_text(content.strip())

    return ""


# --------------------------------------------------
# 15. COLLECT RESEARCH SOURCES
# --------------------------------------------------

def collect_research_sources(execution_results):

    sources = []
    seen_urls = set()

    for result in execution_results:

        if result.execution_status != "completed":
            continue

        output = result.output

        if not isinstance(output, dict):
            continue

        source_lists = [
            output.get("sources", []),
            output.get("research_sources", []),
        ]

        for source_list in source_lists:

            if not isinstance(source_list, list):
                continue

            for source in source_list:

                if not isinstance(source, dict):
                    continue

                title = source.get("title")
                url = source.get("url")

                if not isinstance(title, str):
                    continue

                if not isinstance(url, str):
                    continue

                if not url.startswith(
                    ("https://", "http://")
                ):
                    continue

                if url in seen_urls:
                    continue

                seen_urls.add(url)

                sources.append({
                    "title": sanitize_text(title),
                    "url": sanitize_text(url),
                })

    return sources


# --------------------------------------------------
# 16. BUILD CONTROLLED FINAL RESPONSE
# --------------------------------------------------

def build_final_response(
    workflow_status,
    execution_results,
    summary,
    generated_files,
    validation_errors=None,
):

    validation_errors = validation_errors or []

    status_messages = {
        "completed": "Workflow completed successfully.",

        "partially_completed": (
            "Workflow is partially completed."
        ),

        "partially_failed": (
            "Workflow produced some results, but "
            "not all requirements were satisfied."
        ),

        "failed": (
            "Workflow could not be completed."
        ),
    }

    sections = [
        status_messages.get(
            workflow_status,
            "Workflow execution finished.",
        ),

        (
            f"PromptPilot processed "
            f"{summary.total_steps} execution steps.\n"
            f"Successfully completed: "
            f"{summary.completed_steps}\n"
            f"Failed: {summary.failed_steps}\n"
            f"Pending: {summary.pending_steps}"
        ),
    ]

    # Add generated content when no PDF is available.

    pdf_available = any(
        file.file_type == "pdf"
        for file in generated_files
    )

    if not pdf_available:

        content = collect_final_content(
            execution_results
        )

        if content:

            sections.append(
                "Generated Content:\n\n" + content
            )

    # Preserve research references.

    research_sources = collect_research_sources(
        execution_results
    )

    if research_sources:

        source_lines = [
            f"- {source['title']}: {source['url']}"
            for source in research_sources
        ]

        sections.append(
            f"Research Sources "
            f"({len(research_sources)}):\n"
            + "\n".join(source_lines)
        )

    # Preserve automation operation results.

    automation_lines = []

    for result in execution_results:

        if (
            result.agent != "automation"
            or result.execution_status != "completed"
            or not isinstance(result.output, dict)
        ):
            continue

        output = result.output

        action = output.get(
            "action",
            "automation",
        )

        target = output.get("target", "")

        automation_lines.append(
            f"- Operation: {action}"
        )

        if target:

            automation_lines.append(
                f"  Target: {target}"
            )

        message = output.get("message")

        if isinstance(message, str) and message:

            automation_lines.append(
                f"  Result: {message}"
            )

        if action == "check_file_exists":

            automation_lines.append(
                f"  Exists: {output.get('exists', False)}"
            )

        if action == "list_files":

            items = output.get("items", [])

            if isinstance(items, list):

                automation_lines.append(
                    f"  Total items: {len(items)}"
                )

                for item in items:

                    if isinstance(item, str):

                        automation_lines.append(
                            f"  - {item}"
                        )

                    elif isinstance(item, dict):

                        name = item.get(
                            "name",
                            item.get("file_name", ""),
                        )

                        if name:

                            automation_lines.append(
                                f"  - {name}"
                            )

    if automation_lines:

        sections.append(
            "Automation Results:\n"
            + "\n".join(automation_lines)
        )

    # Add controlled execution errors.

    failed_results = [
        result
        for result in execution_results
        if result.execution_status == "failed"
    ]

    if failed_results:

        error_lines = [
            f"- Step {result.step_number}: {result.error}"
            for result in failed_results
        ]

        sections.append(
            "Execution Errors:\n"
            + "\n".join(error_lines)
        )

    # Add final validation errors.

    if validation_errors:

        validation_lines = [
            f"- {error}"
            for error in validation_errors
        ]

        sections.append(
            "Validation Issues:\n"
            + "\n".join(validation_lines)
        )

    # Add verified available downloads.

    if generated_files:

        download_lines = [
            f"- {file.file_name}"
            for file in generated_files
        ]

        sections.append(
            "Available Downloads:\n"
            + "\n".join(download_lines)
        )

    return sanitize_text(
        "\n\n".join(sections)
    )


# --------------------------------------------------
# 17. TASK HISTORY PERSISTENCE
# --------------------------------------------------

def persist_task_history(
    task_response: TaskResponse,
    created_at: datetime,
    completed_at: datetime,
    *,
    user_id: str,
) -> bool:
    """Save task history without changing workflow status."""

    try:

        # Import locally so database initialization failures
        # do not prevent normal workflow execution.

        from app.database.repositories.task_repository import (
            save_task,
        )

        save_task(
            task_response=task_response,
            created_at=created_at,
            completed_at=completed_at,
            user_id=user_id,
        )

        print(
            "[TASK SERVICE] "
            "Task history saved successfully."
        )

        return True

    except Exception:

        logger.exception(
            "Task history persistence failed. Task ID: %s",
            task_response.task_id,
        )

        print(
            "[TASK SERVICE] Warning: "
            "Task execution finished, but history "
            "could not be saved."
        )

        return False


# --------------------------------------------------
# 18. MAIN TASK EXECUTION SERVICE
# --------------------------------------------------

def execute_task(
    prompt: str,
    upload_file: Optional[UploadFile] = None,
    *,
    user_id: str,
) -> TaskResponse:

    start_time = perf_counter()

    created_at = get_utc_now()

    task_id = uuid4().hex

    validated_prompt = validate_prompt(prompt)

    workspace = TaskWorkspace(user_id, task_id)
    try:
        workspace.create()
    except (OSError, ValueError, RuntimeError):
        raise HTTPException(status_code=500, detail="Task storage is unavailable.") from None

    uploaded_filename = None
    file_path = ""

    print(
        "\n[TASK SERVICE] Starting task execution..."
    )

    print(
        f"[TASK SERVICE] Task ID: {task_id}"
    )

    print(
        f"[TASK SERVICE] Created at: "
        f"{created_at.isoformat()}"
    )

    # ----------------------------------------------
    # PROCESS OPTIONAL FILE UPLOAD
    # ----------------------------------------------

    if upload_file is not None:

        file_info = save_uploaded_file(
            upload_file, workspace=workspace
        )

        uploaded_filename = file_info[
            "original_filename"
        ]

        file_path = file_info["file_path"]

        print(
            "[TASK SERVICE] Uploaded file processed."
        )

    else:

        print(
            "[TASK SERVICE] No uploaded file provided."
        )

    try:

        # ------------------------------------------
        # EXECUTE LANGGRAPH WORKFLOW
        # ------------------------------------------

        print(
            "[TASK SERVICE] Invoking LangGraph..."
        )

        workflow_result = run_planning_workflow(
            user_prompt=validated_prompt,
            file_path=file_path,
            workspace=workspace,
        )

        if not isinstance(workflow_result, dict):

            raise RuntimeError(
                "LangGraph returned an invalid result."
            )

        raw_results = workflow_result.get(
            "execution_results",
            [],
        )

        if not isinstance(raw_results, list):

            raise RuntimeError(
                "Invalid workflow execution results."
            )

        # ------------------------------------------
        # PROCESS WORKFLOW OUTPUT
        # ------------------------------------------

        execution_plan = process_execution_plan(
            workflow_result
        )

        generated_files = collect_generated_files(
            raw_results, workspace=workspace
        )

        execution_results = process_execution_results(
            raw_results
        )

        execution_summary = build_execution_summary(
            execution_results,
            planned_count=len(execution_plan),
        )

        # ------------------------------------------
        # VALIDATE EXECUTION COVERAGE
        # ------------------------------------------

        coverage_errors = validate_execution_coverage(
            execution_plan,
            execution_results,
        )

        # ------------------------------------------
        # VALIDATE FINAL DELIVERABLES
        # ------------------------------------------

        deliverable_errors = validate_final_deliverables(
            prompt=validated_prompt,
            raw_results=raw_results,
            generated_files=generated_files,
            workspace=workspace,
        )

        validation_errors = list(
            dict.fromkeys(
                coverage_errors + deliverable_errors
            )
        )

        # ------------------------------------------
        # DETERMINE FINAL WORKFLOW STATUS
        # ------------------------------------------

        workflow_status = determine_workflow_status(
            workflow_result,
            execution_summary,
            validation_errors,
        )

        # ------------------------------------------
        # BUILD FINAL RESPONSE
        # ------------------------------------------

        final_response = build_final_response(
            workflow_status=workflow_status,
            execution_results=execution_results,
            summary=execution_summary,
            generated_files=generated_files,
            validation_errors=validation_errors,
        )

        errors = [
            result.error
            for result in execution_results
            if result.error
        ]

        errors.extend(validation_errors)

        errors = list(
            dict.fromkeys(errors)
        )

        if workflow_status == "failed" and not errors:

            errors.append(
                "The requested workflow could not be completed."
            )

        execution_time = round(
            perf_counter() - start_time,
            2,
        )

        print(
            f"[TASK SERVICE] Status: {workflow_status}"
        )

        print(
            f"[TASK SERVICE] Execution time: "
            f"{execution_time} seconds"
        )

        print(
            f"[TASK SERVICE] Generated files: "
            f"{len(generated_files)}"
        )

        print(
            f"[TASK SERVICE] Validation issues: "
            f"{len(validation_errors)}"
        )

        # ------------------------------------------
        # BUILD STRUCTURED TASK RESPONSE
        # ------------------------------------------

        task_response = TaskResponse(
            success=workflow_status == "completed",
            task_id=task_id,
            prompt=validated_prompt,
            status=workflow_status,
            uploaded_file=uploaded_filename,
            execution_plan=execution_plan,
            execution_results=execution_results,
            execution_summary=execution_summary,
            final_response=final_response,
            generated_files=generated_files,
            errors=errors,
            execution_time_seconds=execution_time,
        )

    except Exception:

        logger.exception(
            "Task execution failed. Task ID: %s",
            task_id,
        )

        execution_time = round(
            perf_counter() - start_time,
            2,
        )

        # ------------------------------------------
        # BUILD FAILED TASK RESPONSE
        # ------------------------------------------

        task_response = TaskResponse(
            success=False,
            task_id=task_id,
            prompt=validated_prompt,
            status="failed",
            uploaded_file=uploaded_filename,
            execution_plan=[],
            execution_results=[],
            execution_summary=ExecutionSummary(),
            final_response=(
                "PromptPilot could not complete "
                "the requested workflow. "
                "Please try again."
            ),
            generated_files=[],
            errors=[
                "Task execution failed."
            ],
            execution_time_seconds=execution_time,
        )

    # ----------------------------------------------
    # RECORD TASK COMPLETION TIMESTAMP
    # ----------------------------------------------

    completed_at = get_utc_now()

    print(
        f"[TASK SERVICE] Completed at: "
        f"{completed_at.isoformat()}"
    )

    # ----------------------------------------------
    # SAVE TASK HISTORY IN MONGODB
    # ----------------------------------------------

    print(
        "[TASK SERVICE] Saving task history..."
    )

    history_saved = persist_task_history(
        task_response=task_response,
        created_at=created_at,
        completed_at=completed_at,
        user_id=workspace.user_id,
    )

    print(
        f"[TASK SERVICE] History saved: "
        f"{history_saved}"
    )

    # ----------------------------------------------
    # RETURN ORIGINAL WORKFLOW RESPONSE
    # ----------------------------------------------

    if not history_saved:
        raise HTTPException(status_code=503, detail="Task history could not be saved. Please try again.")

    return task_response
