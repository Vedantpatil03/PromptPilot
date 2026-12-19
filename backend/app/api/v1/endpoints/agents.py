
"""Available agent information endpoints for PromptPilot."""

from fastapi import APIRouter

from app.schemas.task_schema import (
    AgentInfo,
    AgentsResponse,
)


router = APIRouter()


# --------------------------------------------------
# AVAILABLE AGENTS
# --------------------------------------------------

AVAILABLE_AGENTS = [

    AgentInfo(
        agent_id="planning",
        name="Task Planning Agent",
        description=(
            "Understands user requests, decomposes complex "
            "tasks and selects appropriate specialized agents."
        ),
        capabilities=[
            "Natural language task understanding",
            "Task decomposition",
            "Dynamic agent selection",
            "Execution plan generation",
            "Multi-agent workflow coordination",
        ],
        status="available",
    ),

    AgentInfo(
        agent_id="research",
        name="Research Agent",
        description=(
            "Retrieves information from web sources "
            "and generates research summaries with references."
        ),
        capabilities=[
            "Web information retrieval",
            "Topic research",
            "Research summarization",
            "Source reference collection",
            "Research-based content preparation",
        ],
        status="available",
    ),

    AgentInfo(
        agent_id="document",
        name="Document Processing Agent",
        description=(
            "Processes PDF documents and generates "
            "structured PDF reports."
        ),
        capabilities=[
            "PDF text extraction",
            "Document summarization",
            "Document question answering",
            "PDF report generation",
            "Chart embedding in PDF reports",
        ],
        status="available",
    ),

    AgentInfo(
        agent_id="content",
        name="Content Generation Agent",
        description=(
            "Generates structured written content using "
            "user requests and previous agent outputs."
        ),
        capabilities=[
            "Professional email generation",
            "Report writing",
            "Social media content generation",
            "Research-based content generation",
            "Verified numerical report generation",
        ],
        status="available",
    ),

    AgentInfo(
        agent_id="data_analysis",
        name="Data Analysis Agent",
        description=(
            "Analyzes CSV and Excel datasets and "
            "generates statistical insights and charts."
        ),
        capabilities=[
            "CSV and XLSX dataset processing",
            "Descriptive statistical analysis",
            "Missing value identification",
            "Top product and group analysis",
            "Bar chart generation",
            "Verified numerical findings",
        ],
        status="available",
    ),

    AgentInfo(
        agent_id="automation",
        name="Automation Agent",
        description=(
            "Executes controlled file and folder operations "
            "within designated project directories."
        ),
        capabilities=[
            "Folder creation inside outputs",
            "Text file creation inside outputs",
            "File and folder listing",
            "File existence verification",
            "Saving previous agent outputs",
        ],
        status="available",
    ),
]


# --------------------------------------------------
# GET ALL AVAILABLE AGENTS
# --------------------------------------------------

@router.get(
    "/agents",
    response_model=AgentsResponse,
    summary="Get available PromptPilot agents",
    description=(
        "Returns all six registered agents along with "
        "their descriptions and supported capabilities."
    ),
)
def get_available_agents():

    return AgentsResponse(
        success=True,
        total_agents=len(AVAILABLE_AGENTS),
        agents=AVAILABLE_AGENTS,
    )
