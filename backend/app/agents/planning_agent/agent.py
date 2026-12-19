
"""Intelligent Task Planning Agent for PromptPilot."""

import json
import re

from app.integrations.groq_client import client, GROQ_MODEL
from app.agents.planning_agent.prompts import (
    PLANNING_SYSTEM_PROMPT
)


# --------------------------------------------------
# CONFIGURATION
# --------------------------------------------------

VALID_AGENTS = {
    "research",
    "document",
    "content",
    "data_analysis",
    "automation",
}

VALID_TASK_TYPES = {
    "research",
    "document",
    "content",
    "data_analysis",
    "automation",
    "general",
}

VALID_COMPLEXITIES = {
    "simple",
    "medium",
    "complex",
}

MAX_STEPS = 20
MAX_PROMPT_LENGTH = 10000


# --------------------------------------------------
# DETECT PDF GENERATION REQUEST
# --------------------------------------------------

def requires_pdf_generation(text: str) -> bool:
    """Detect explicit PDF creation requests."""

    if not isinstance(text, str):
        return False

    text = text.lower().strip()

    # Ignore common explicit negative instructions.
    text = re.sub(
        r"\b(?:do not|don't|never|no need to)\s+"
        r"(?:create|generate|produce|export|make|save|"
        r"prepare|write)\b[^.;\n]*",
        "",
        text,
    )

    patterns = [
        r"\b(?:generate|create|produce|export|make|"
        r"prepare|write|save|compile|deliver|provide)"
        r"\b[^.;\n]{0,100}\bpdf\b",

        r"\b(?:as|into|in|to)\s+(?:a\s+)?pdf\b",

        r"\bpdf\s+(?:report|file|document|output)"
        r"\s+(?:generation|creation|export)\b",
    ]

    return any(
        re.search(pattern, text)
        for pattern in patterns
    )


# --------------------------------------------------
# DETECT CHART GENERATION REQUEST
# --------------------------------------------------

def requires_chart_generation(text: str) -> bool:
    """Detect explicit chart creation requests."""

    if not isinstance(text, str):
        return False

    text = text.lower().strip()

    text = re.sub(
        r"\b(?:do not|don't|never|no need to)\s+"
        r"(?:create|generate|plot|draw|make|"
        r"produce|include|embed)\b[^.;\n]*",
        "",
        text,
    )

    patterns = [
        r"\b(?:generate|create|plot|draw|make|"
        r"produce|include|embed|visualize|visualise)"
        r"\b[^.;\n]{0,100}"
        r"\b(?:charts?|bar graphs?|visualizations?|"
        r"visualisations?)\b",

        r"\b(?:bar chart|bar graph)\s+generation\b",
    ]

    return any(
        re.search(pattern, text)
        for pattern in patterns
    )


# --------------------------------------------------
# DETECT EXISTING CHART STEP
# --------------------------------------------------

def is_chart_step(step: dict) -> bool:

    if step.get("agent") != "data_analysis":
        return False

    task = step.get("task", "").lower()

    return any(
        keyword in task
        for keyword in [
            "chart",
            "visualization",
            "visualisation",
            "bar graph",
        ]
    )


# --------------------------------------------------
# DETECT EXISTING PDF GENERATION STEP
# --------------------------------------------------

def is_pdf_step(step: dict) -> bool:

    if step.get("agent") != "document":
        return False

    return requires_pdf_generation(
        step.get("task", "")
    )


# --------------------------------------------------
# CREATE STANDARD EXECUTION STEP
# --------------------------------------------------

def create_execution_step(
    agent: str,
    task: str,
    expected_output: str,
) -> dict:

    return {
        "step_number": 0,
        "agent": agent,
        "task": task,
        "expected_output": expected_output,
    }


# --------------------------------------------------
# EXTRACT JSON RESPONSE
# --------------------------------------------------

def extract_json_response(raw_response: str) -> dict:

    if not isinstance(raw_response, str):

        raise ValueError(
            "Planning Agent returned an invalid response."
        )

    raw_response = raw_response.strip()

    if not raw_response:

        raise ValueError(
            "Planning Agent returned an empty response."
        )

    # Remove accidental Markdown code fences.
    raw_response = re.sub(
        r"^```(?:json)?\s*",
        "",
        raw_response,
        flags=re.IGNORECASE,
    )

    raw_response = re.sub(
        r"\s*```$",
        "",
        raw_response,
    ).strip()

    try:

        plan = json.loads(raw_response)

    except json.JSONDecodeError:

        match = re.search(
            r"\{.*\}",
            raw_response,
            re.DOTALL,
        )

        if not match:

            raise ValueError(
                "Planning Agent did not return valid JSON."
            )

        try:

            plan = json.loads(match.group())

        except json.JSONDecodeError as error:

            raise ValueError(
                "Invalid JSON returned by Planning Agent."
            ) from error

    if not isinstance(plan, dict):

        raise ValueError(
            "Execution plan must be a JSON object."
        )

    return plan


# --------------------------------------------------
# VALIDATE PLAN STRUCTURE
# --------------------------------------------------

def validate_plan_structure(plan: dict) -> dict:

    if not isinstance(plan, dict):

        raise ValueError(
            "Execution plan must be a dictionary."
        )

    required_fields = {
        "task_name",
        "task_type",
        "complexity",
        "description",
        "steps",
    }

    if not required_fields.issubset(plan):

        raise ValueError(
            "Planning Agent returned an incomplete plan."
        )

    for field in [
        "task_name",
        "task_type",
        "complexity",
        "description",
    ]:

        value = plan[field]

        if not isinstance(value, str) or not value.strip():

            raise ValueError(
                f"Invalid plan field: {field}"
            )

        plan[field] = value.strip()

    if plan["task_type"] not in VALID_TASK_TYPES:

        plan["task_type"] = "general"

    if plan["complexity"] not in VALID_COMPLEXITIES:

        plan["complexity"] = "medium"

    steps = plan["steps"]

    if not isinstance(steps, list) or not steps:

        raise ValueError(
            "Execution plan must contain at least one step."
        )

    if len(steps) > MAX_STEPS:

        raise ValueError(
            "Execution plan exceeds the maximum allowed steps."
        )

    validated_steps = []

    for step in steps:

        if not isinstance(step, dict):

            raise ValueError(
                "Each execution step must be a dictionary."
            )

        agent = step.get("agent")
        task = step.get("task")

        if not isinstance(agent, str):

            raise ValueError(
                "A planned step has an invalid agent."
            )

        agent = agent.strip().lower()

        if agent not in VALID_AGENTS:

            raise ValueError(
                f"Unsupported execution agent: {agent}"
            )

        if not isinstance(task, str) or not task.strip():

            raise ValueError(
                "A planned step is missing its task description."
            )

        expected_output = step.get(
            "expected_output",
            ""
        )

        if not isinstance(expected_output, str):

            expected_output = ""

        validated_steps.append({
            "step_number": len(validated_steps) + 1,
            "agent": agent,
            "task": task.strip(),
            "expected_output": (
                expected_output.strip()
                or "Completed task result"
            ),
        })

    plan["steps"] = validated_steps

    return plan


# --------------------------------------------------
# CORRECT MISASSIGNED PDF TASKS
# --------------------------------------------------

def correct_pdf_assignments(
    steps: list,
    pdf_required: bool,
) -> list:

    corrected_steps = []

    for step in steps:

        agent = step["agent"]
        task = step["task"]

        # Content agents prepare text, not PDF files.
        if (
            pdf_required
            and agent == "content"
            and requires_pdf_generation(task)
        ):

            corrected_steps.append(
                create_execution_step(
                    agent="content",
                    task=(
                        "Prepare structured report text using "
                        "the user's requirements and previous "
                        "agent outputs. Preserve verified "
                        "numerical findings and research "
                        "references when available."
                    ),
                    expected_output="Structured report text",
                )
            )

            print(
                "[Planning Agent] Corrected PDF task "
                "assigned to Content Agent."
            )

        else:

            corrected_steps.append(step)

    return corrected_steps


# --------------------------------------------------
# ENSURE REQUIRED CHART STEP
# --------------------------------------------------

def ensure_chart_step(
    steps: list,
    chart_required: bool,
) -> list:

    if not chart_required:

        return steps

    if any(is_chart_step(step) for step in steps):

        return steps

    chart_step = create_execution_step(
        agent="data_analysis",
        task=(
            "Generate a bar chart or appropriate supported "
            "visualization using the uploaded dataset and "
            "previous numerical analysis results."
        ),
        expected_output="Generated chart image",
    )

    # Insert chart after the last data analysis step.
    analysis_indexes = [
        index
        for index, step in enumerate(steps)
        if step["agent"] == "data_analysis"
    ]

    if analysis_indexes:

        insert_index = analysis_indexes[-1] + 1

    else:

        # Place chart before content or PDF generation.
        insert_index = next(
            (
                index
                for index, step in enumerate(steps)
                if step["agent"] == "content"
                or is_pdf_step(step)
            ),
            len(steps),
        )

    steps.insert(
        insert_index,
        chart_step,
    )

    print(
        "[Planning Agent] Added missing chart generation step."
    )

    return steps


# --------------------------------------------------
# ENSURE REQUIRED PDF STEP
# --------------------------------------------------

def ensure_pdf_step(
    steps: list,
    pdf_required: bool,
    chart_required: bool,
) -> list:

    if not pdf_required:

        return steps

    if any(is_pdf_step(step) for step in steps):

        return steps

    task = (
        "Generate the actual PDF report file using "
        "previously generated report content, research "
        "findings or verified numerical analysis. "
        "Preserve the user's requested report requirements."
    )

    if chart_required:

        task += (
            " Embed the previously generated chart "
            "inside the PDF report."
        )

    pdf_step = create_execution_step(
        agent="document",
        task=task,
        expected_output="Generated PDF report file",
    )

    # Insert PDF generation after its content dependencies.
    dependency_indexes = [
        index
        for index, step in enumerate(steps)
        if step["agent"] in {
            "research",
            "data_analysis",
            "content",
        }
    ]

    if dependency_indexes:

        insert_index = dependency_indexes[-1] + 1

    else:

        insert_index = len(steps)

    steps.insert(
        insert_index,
        pdf_step,
    )

    print(
        "[Planning Agent] Added missing PDF generation step."
    )

    return steps


# --------------------------------------------------
# VALIDATE DELIVERABLE COVERAGE
# --------------------------------------------------

def validate_deliverable_coverage(
    steps: list,
    pdf_required: bool,
    chart_required: bool,
):

    if pdf_required:

        if not any(
            is_pdf_step(step)
            for step in steps
        ):

            raise ValueError(
                "Execution plan does not cover "
                "requested PDF generation."
            )

    if chart_required:

        if not any(
            is_chart_step(step)
            for step in steps
        ):

            raise ValueError(
                "Execution plan does not cover "
                "requested chart generation."
            )

    if pdf_required and chart_required:

        chart_indexes = [
            index
            for index, step in enumerate(steps)
            if is_chart_step(step)
        ]

        pdf_indexes = [
            index
            for index, step in enumerate(steps)
            if is_pdf_step(step)
        ]

        if min(chart_indexes) >= min(pdf_indexes):

            raise ValueError(
                "Chart generation must occur "
                "before PDF generation."
            )


# --------------------------------------------------
# INTELLIGENT PLAN CORRECTION
# --------------------------------------------------

def correct_execution_plan(
    plan: dict,
    user_prompt: str,
) -> dict:

    pdf_required = requires_pdf_generation(
        user_prompt
    )

    chart_required = requires_chart_generation(
        user_prompt
    )

    print(
        f"[Planning Agent] PDF required: {pdf_required}"
    )

    print(
        f"[Planning Agent] Chart required: {chart_required}"
    )

    steps = plan["steps"]

    steps = correct_pdf_assignments(
        steps,
        pdf_required,
    )

    steps = ensure_chart_step(
        steps,
        chart_required,
    )

    steps = ensure_pdf_step(
        steps,
        pdf_required,
        chart_required,
    )

    if len(steps) > MAX_STEPS:

        raise ValueError(
            "Corrected plan exceeds maximum allowed steps."
        )

    # Renumber steps after automatic correction.
    for index, step in enumerate(steps, start=1):

        step["step_number"] = index

    validate_deliverable_coverage(
        steps,
        pdf_required,
        chart_required,
    )

    plan["steps"] = steps

    if len(steps) > 1 and plan["complexity"] == "simple":

        plan["complexity"] = "medium"

    print(
        f"[Planning Agent] Validated execution plan "
        f"contains {len(steps)} steps."
    )

    return plan


# --------------------------------------------------
# MAIN PLANNING AGENT
# --------------------------------------------------

def create_task_plan(user_prompt: str) -> dict:
    """Generate, validate and correct a task plan."""

    if not isinstance(user_prompt, str):

        raise ValueError(
            "User prompt must be a string."
        )

    user_prompt = user_prompt.strip()

    if not user_prompt:

        raise ValueError(
            "User prompt cannot be empty."
        )

    if len(user_prompt) > MAX_PROMPT_LENGTH:

        raise ValueError(
            "User prompt exceeds maximum allowed length."
        )

    print(
        "[Planning Agent] Generating initial execution plan..."
    )

    completion = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {
                "role": "system",
                "content": PLANNING_SYSTEM_PROMPT,
            },
            {
                "role": "user",
                "content": user_prompt,
            },
        ],
        temperature=0.2,
        max_completion_tokens=2000,
    )

    raw_response = (
        completion.choices[0].message.content or ""
    )

    # Step 1: Extract JSON.
    plan = extract_json_response(
        raw_response
    )

    # Step 2: Validate structure.
    plan = validate_plan_structure(
        plan
    )

    # Step 3: Correct missing or misassigned deliverables.
    plan = correct_execution_plan(
        plan,
        user_prompt,
    )

    # Step 4: Validate corrected structure.
    plan = validate_plan_structure(
        plan
    )

    print(
        "[Planning Agent] Execution plan "
        "generated and validated successfully."
    )

    return plan
