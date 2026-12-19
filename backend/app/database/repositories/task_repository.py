"""Task repository."""

"""MongoDB task repository for PromptPilot."""

import logging

from datetime import datetime
from typing import Optional

from bson import BSON
from bson.errors import InvalidDocument

from pymongo import ASCENDING, DESCENDING
from pymongo.errors import PyMongoError, DuplicateKeyError

from app.database.connection import database

from app.database.models.task_model import (
    TASKS_COLLECTION_NAME,
    build_task_document,
    serialize_task_document,
)

from app.schemas.task_schema import TaskResponse
from app.core.task_workspace import validate_owner_id


logger = logging.getLogger(__name__)


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

tasks_collection = database[TASKS_COLLECTION_NAME]

DEFAULT_PAGE_SIZE = 10
MAX_PAGE_SIZE = 100

# Conservative size limit below MongoDB's 16 MiB limit.
MAX_DOCUMENT_SIZE = 15 * 1024 * 1024

VALID_TASK_STATUSES = {
    "completed",
    "partially_completed",
    "partially_failed",
    "failed",
}


# --------------------------------------------------
# CUSTOM REPOSITORY EXCEPTION
# --------------------------------------------------

class TaskRepositoryError(Exception):
    """Raised when a task repository operation fails."""

    pass


# --------------------------------------------------
# 1. INITIALIZE DATABASE INDEXES
# --------------------------------------------------

def initialize_task_indexes() -> bool:
    """Create indexes required for task history queries."""

    try:

        # Ensure every PromptPilot task ID is unique.

        tasks_collection.create_index(
            [("task_id", ASCENDING)],
            unique=True,
            name="unique_task_id",
        )

        # Optimize latest-task retrieval.

        tasks_collection.create_index(
            [
                ("created_at", DESCENDING),
                ("task_id", ASCENDING),
            ],
            name="task_created_at_index",
        )

        # Optimize status-based history filtering.

        tasks_collection.create_index(
            [
                ("status", ASCENDING),
                ("created_at", DESCENDING),
                ("task_id", ASCENDING),
            ],
            name="task_status_created_at_index",
        )

        tasks_collection.create_index(
            [("user_id", ASCENDING), ("created_at", DESCENDING), ("task_id", ASCENDING)],
            name="task_owner_created_at_index",
        )

        tasks_collection.create_index(
            [("user_id", ASCENDING), ("status", ASCENDING),
             ("created_at", DESCENDING), ("task_id", ASCENDING)],
            name="task_owner_status_created_at_index",
        )

        print(
            "[TASK REPOSITORY] "
            "Database indexes initialized successfully."
        )

        return True

    except PyMongoError:

        logger.exception(
            "Unable to initialize task indexes."
        )

        raise TaskRepositoryError(
            "Unable to initialize task history storage."
        ) from None


# --------------------------------------------------
# 2. VALIDATE DOCUMENT SIZE
# --------------------------------------------------

def validate_document_size(document: dict) -> int:
    """Validate BSON compatibility and document size."""

    try:

        encoded_document = BSON.encode(document)

        document_size = len(encoded_document)

    except (InvalidDocument, TypeError, ValueError, OverflowError):

        raise TaskRepositoryError(
            "Task record contains unsupported database values."
        ) from None

    if document_size > MAX_DOCUMENT_SIZE:

        raise TaskRepositoryError(
            "Task record exceeds the supported storage size."
        )

    return document_size


# --------------------------------------------------
# 3. SAVE TASK EXECUTION RECORD
# --------------------------------------------------

def save_task(
    task_response: TaskResponse,
    created_at: datetime,
    completed_at: datetime,
    *,
    user_id: str,
) -> dict:
    """Store a completed task execution record."""

    task_document = build_task_document(
        task_response=task_response,
        created_at=created_at,
        completed_at=completed_at,
        user_id=validate_owner_id(user_id),
    )

    document_size = validate_document_size(
        task_document
    )

    try:

        result = tasks_collection.insert_one(
            task_document
        )

        print(
            "[TASK REPOSITORY] "
            "Task saved successfully."
        )

        print(
            f"[TASK REPOSITORY] "
            f"Task ID: {task_response.task_id}"
        )

        print(
            f"[TASK REPOSITORY] "
            f"Document size: {document_size} bytes"
        )

        return {
            "success": True,
            "task_id": task_response.task_id,
            "document_id": str(result.inserted_id),
            "document_size_bytes": document_size,
            "message": "Task history saved successfully.",
        }

    except DuplicateKeyError:

        logger.warning(
            "Duplicate task ID: %s",
            task_response.task_id,
        )

        raise TaskRepositoryError(
            "A task with this ID already exists."
        ) from None

    except PyMongoError:

        logger.exception(
            "Unable to save task. Task ID: %s",
            task_response.task_id,
        )

        raise TaskRepositoryError(
            "Unable to save task history."
        ) from None


# --------------------------------------------------
# 4. VALIDATE TASK ID
# --------------------------------------------------

def validate_task_id(task_id: str) -> str:

    if not isinstance(task_id, str):

        raise ValueError(
            "Task ID must be a string."
        )

    task_id = task_id.strip()

    if not task_id:

        raise ValueError(
            "Task ID cannot be empty."
        )

    if len(task_id) != 32:

        raise ValueError(
            "Invalid task ID format."
        )

    if any(
        character not in "0123456789abcdef"
        for character in task_id
    ):

        raise ValueError(
            "Invalid task ID format."
        )

    return task_id


# --------------------------------------------------
# 5. RETRIEVE TASK BY ID
# --------------------------------------------------

def get_task_by_id(
    task_id: str,
    *,
    user_id: str,
) -> Optional[dict]:
    """Retrieve the complete record of a specific task."""

    validated_task_id = validate_task_id(
        task_id
    )

    try:

        document = tasks_collection.find_one(
            {
                "task_id": validated_task_id,
                "user_id": validate_owner_id(user_id),
            },
            {
                "_id": 0
            },
        )

        if document is None:

            return None

        return serialize_task_document(
            document
        )

    except PyMongoError:

        logger.exception(
            "Unable to retrieve task. Task ID: %s",
            validated_task_id,
        )

        raise TaskRepositoryError(
            "Unable to retrieve task details."
        ) from None


# --------------------------------------------------
# 6. VALIDATE PAGINATION PARAMETERS
# --------------------------------------------------

def validate_pagination(
    page: int,
    page_size: int,
):

    if type(page) is not int or page < 1:

        raise ValueError(
            "Page number must be a positive integer."
        )

    if (
        type(page_size) is not int
        or not 1 <= page_size <= MAX_PAGE_SIZE
    ):

        raise ValueError(
            f"Page size must be between "
            f"1 and {MAX_PAGE_SIZE}."
        )


# --------------------------------------------------
# 7. BUILD TASK HISTORY FILTER
# --------------------------------------------------

def build_history_filter(
    *,
    user_id: str,
    status: Optional[str] = None,
) -> dict:

    query = {"user_id": validate_owner_id(user_id)}

    if status is not None:

        if not isinstance(status, str):

            raise ValueError(
                "Task status must be a string."
            )

        status = status.strip().lower()

        if status not in VALID_TASK_STATUSES:

            raise ValueError(
                "Invalid task status."
            )

        query["status"] = status

    return query


# --------------------------------------------------
# 8. RETRIEVE PAGINATED TASK HISTORY
# --------------------------------------------------

def get_task_history(
    page: int = 1,
    page_size: int = DEFAULT_PAGE_SIZE,
    status: Optional[str] = None,
    *,
    user_id: str,
) -> dict:
    """Retrieve the authenticated owner's paginated task history."""

    validate_pagination(
        page=page,
        page_size=page_size,
    )

    query = build_history_filter(
        user_id=user_id,
        status=status
    )

    skip_count = (page - 1) * page_size

    # Return lightweight history records.
    # Complete results are retrieved using get_task_by_id().

    projection = {
        "_id": 0,
        "task_id": 1,
        "prompt": 1,
        "success": 1,
        "status": 1,
        "uploaded_file": 1,
        "execution_summary": 1,
        "generated_files": 1,
        "execution_time_seconds": 1,
        "created_at": 1,
        "completed_at": 1,
    }

    try:

        total_tasks = tasks_collection.count_documents(
            query
        )

        cursor = (
            tasks_collection
            .find(query, projection)
            .sort([
                ("created_at", DESCENDING),
                ("task_id", ASCENDING),
            ])
            .skip(skip_count)
            .limit(page_size)
        )

        tasks = [
            serialize_task_document(document)
            for document in cursor
        ]

        total_pages = (
            total_tasks + page_size - 1
        ) // page_size

        return {
            "success": True,
            "page": page,
            "page_size": page_size,
            "total_tasks": total_tasks,
            "total_pages": total_pages,
            "has_next_page": page < total_pages,
            "has_previous_page": page > 1,
            "tasks": tasks,
        }

    except PyMongoError:

        logger.exception(
            "Unable to retrieve task history."
        )

        raise TaskRepositoryError(
            "Unable to retrieve task history."
        ) from None


# --------------------------------------------------
# 9. DELETE AN OWNED, FINISHED TASK RECORD
# --------------------------------------------------

def delete_completed_task_record(task_id: str, *, user_id: str) -> bool:
    """Delete only a finished record belonging to the authenticated account."""
    query = {
        "task_id": validate_task_id(task_id),
        "user_id": validate_owner_id(user_id),
        "status": {"$in": sorted(VALID_TASK_STATUSES)},
    }
    try:
        result = tasks_collection.delete_one(query)
        return result.deleted_count == 1
    except PyMongoError:
        logger.exception("Unable to delete task record. Task ID: %s", task_id)
        raise TaskRepositoryError("Unable to delete task history.") from None
