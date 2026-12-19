"""Task persistence model."""

"""MongoDB task history model for PromptPilot."""

from datetime import datetime, timezone

from app.schemas.task_schema import TaskResponse
from app.core.task_workspace import validate_owner_id


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

TASKS_COLLECTION_NAME = "tasks"


# --------------------------------------------------
# 1. GENERATE CURRENT UTC TIMESTAMP
# --------------------------------------------------

def get_utc_now() -> datetime:
    """Return the current timezone-aware UTC timestamp."""

    return datetime.now(timezone.utc)


# --------------------------------------------------
# 2. VALIDATE TASK TIMESTAMPS
# --------------------------------------------------

def validate_timestamps(
    created_at: datetime,
    completed_at: datetime,
):

    if not isinstance(created_at, datetime):

        raise ValueError(
            "created_at must be a datetime object."
        )

    if not isinstance(completed_at, datetime):

        raise ValueError(
            "completed_at must be a datetime object."
        )

    if (
        created_at.tzinfo is None
        or created_at.utcoffset() is None
    ):

        raise ValueError(
            "created_at must be timezone-aware."
        )

    if (
        completed_at.tzinfo is None
        or completed_at.utcoffset() is None
    ):

        raise ValueError(
            "completed_at must be timezone-aware."
        )

    if completed_at < created_at:

        raise ValueError(
            "Completion time cannot be before creation time."
        )


# --------------------------------------------------
# 3. BUILD MONGODB TASK DOCUMENT
# --------------------------------------------------

def build_task_document(
    task_response: TaskResponse,
    created_at: datetime,
    completed_at: datetime,
    *,
    user_id: str,
) -> dict:

    if not isinstance(task_response, TaskResponse):

        raise TypeError(
            "Expected a valid TaskResponse object."
        )

    validate_timestamps(
        created_at=created_at,
        completed_at=completed_at,
    )

    # Convert the existing Pydantic response
    # into a MongoDB-compatible dictionary.

    task_document = task_response.model_dump(
        mode="python"
    )

    # The identity comes only from the authenticated service.
    task_document["user_id"] = validate_owner_id(user_id)

    # Add task execution timestamps in UTC.

    task_document["created_at"] = (
        created_at.astimezone(timezone.utc)
    )

    task_document["completed_at"] = (
        completed_at.astimezone(timezone.utc)
    )

    return task_document


# --------------------------------------------------
# 4. SERIALIZE MONGODB TASK DOCUMENT
# --------------------------------------------------

def serialize_task_document(
    document: dict,
) -> dict:

    if not isinstance(document, dict):

        raise TypeError(
            "Expected a MongoDB document dictionary."
        )

    serialized_document = document.copy()
    serialized_document.pop("user_id", None)

    # Convert MongoDB ObjectId to string.

    if "_id" in serialized_document:

        serialized_document["_id"] = str(
            serialized_document["_id"]
        )

    # Convert timestamps to ISO format for API responses.

    for field in ("created_at", "completed_at"):

        timestamp = serialized_document.get(field)

        if isinstance(timestamp, datetime):

            # PyMongo may return naive UTC datetimes.

            if timestamp.tzinfo is None:

                timestamp = timestamp.replace(
                    tzinfo=timezone.utc
                )

            serialized_document[field] = (
                timestamp.astimezone(
                    timezone.utc
                ).isoformat()
            )

    return serialized_document
