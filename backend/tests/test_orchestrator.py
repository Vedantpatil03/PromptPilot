"""Regression tests for PromptPilot workflow routing."""

from unittest.mock import patch

from app.orchestrator.workflow import run_workflow


def test_workflow_routes_research_requests() -> None:

    task = "Research the applications of artificial intelligence."

    mock_plan = {
        "steps": [
            {
                "agent": "research",
                "task": task,
            }
        ]
    }

    mock_source = {
        "title": "Test Research Source",
        "url": "https://example.com/ai",
        "content": "Artificial intelligence supports automation.",
    }

    mock_research_result = {
        "success": True,
        "query": task,
        "summary": "AI supports automation and decision-making.",
        "sources": [mock_source],
        "retrieved_information": [mock_source],
        "total_sources": 1,
    }

    with patch(
        "app.orchestrator.graph.create_task_plan",
        return_value=mock_plan,
    ) as mock_planner:

        with patch(
            "app.orchestrator.graph.research_topic",
            return_value=mock_research_result,
        ) as mock_research:

            result = run_workflow(task)

    assert result["status"] == "completed"

    assert len(result["execution_results"]) == 1

    execution = result["execution_results"][0]

    assert execution["agent"] == "research"

    assert execution["execution_status"] == "completed"

    assert result["errors"] == []

    assert "https://example.com/ai" in result["final_response"]

    mock_planner.assert_called_once_with(task)

    mock_research.assert_called_once_with(
        query=task,
        max_results=5,
    )