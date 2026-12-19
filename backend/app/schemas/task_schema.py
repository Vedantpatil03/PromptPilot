
"""Pydantic schemas for PromptPilot task execution."""

from typing import Any, Optional, Literal

from pydantic import BaseModel, Field


# --------------------------------------------------
# SUPPORTED STATUS TYPES
# --------------------------------------------------

ExecutionStatus = Literal[
    "completed",
    "failed",
    "pending"
]

WorkflowStatus = Literal[
    "completed",
    "partially_completed",
    "partially_failed",
    "failed"
]


# --------------------------------------------------
# TASK REQUEST SCHEMA
# --------------------------------------------------

class TaskRequest(BaseModel):

    prompt: str = Field(
        ...,
        min_length=1,
        max_length=10000,
        description="User task or natural language prompt"
    )


# --------------------------------------------------
# PLANNED EXECUTION STEP SCHEMA
# --------------------------------------------------

class PlannedStep(BaseModel):

    agent: str

    task: str


# --------------------------------------------------
# AGENT EXECUTION RESULT SCHEMA
# --------------------------------------------------

class AgentExecutionResult(BaseModel):

    step_number: int

    agent: str

    task: str

    execution_status: ExecutionStatus

    output: Optional[dict[str, Any]] = None

    error: Optional[str] = None

    message: Optional[str] = None


# --------------------------------------------------
# GENERATED FILE SCHEMA
# --------------------------------------------------

class GeneratedFile(BaseModel):

    file_name: str

    file_type: str

    file_size_bytes: int = Field(
        default=0,
        ge=0
    )

    download_url: str


# --------------------------------------------------
# EXECUTION SUMMARY SCHEMA
# --------------------------------------------------

class ExecutionSummary(BaseModel):

    total_steps: int = Field(default=0, ge=0)

    completed_steps: int = Field(default=0, ge=0)

    failed_steps: int = Field(default=0, ge=0)

    pending_steps: int = Field(default=0, ge=0)


# --------------------------------------------------
# TASK EXECUTION RESPONSE SCHEMA
# --------------------------------------------------

class TaskResponse(BaseModel):

    success: bool

    task_id: str

    prompt: str

    status: WorkflowStatus

    uploaded_file: Optional[str] = None

    execution_plan: list[PlannedStep] = Field(
        default_factory=list
    )

    execution_results: list[AgentExecutionResult] = Field(
        default_factory=list
    )

    execution_summary: ExecutionSummary = Field(
        default_factory=ExecutionSummary
    )

    final_response: str = ""

    generated_files: list[GeneratedFile] = Field(
        default_factory=list
    )

    errors: list[str] = Field(
        default_factory=list
    )

    execution_time_seconds: float = Field(
        default=0.0,
        ge=0
    )


# --------------------------------------------------
# AGENT INFORMATION SCHEMA
# --------------------------------------------------

class AgentInfo(BaseModel):

    agent_id: str

    name: str

    description: str

    capabilities: list[str] = Field(
        default_factory=list
    )

    status: str = "available"


# --------------------------------------------------
# AVAILABLE AGENTS RESPONSE SCHEMA
# --------------------------------------------------

class AgentsResponse(BaseModel):

    success: bool = True

    total_agents: int = Field(ge=0)

    agents: list[AgentInfo] = Field(
        default_factory=list
    )
