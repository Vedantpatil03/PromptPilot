"""Public workflow interface for PromptPilot."""

from app.orchestrator.graph import run_planning_workflow


# Backward-compatible function name.
run_workflow = run_planning_workflow


__all__ = [
    "run_workflow",
    "run_planning_workflow",
]