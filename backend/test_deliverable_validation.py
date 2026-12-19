
"""Negative validation tests for PromptPilot."""

import unittest

from unittest.mock import patch

from app.services.task_service import (
    execute_task,
    validate_final_deliverables,
    validate_execution_coverage,
    build_execution_summary,
    determine_workflow_status,
)

from app.schemas.task_schema import (
    PlannedStep,
    AgentExecutionResult,
    ExecutionSummary,
)


class TestDeliverableValidation(unittest.TestCase):

    # ----------------------------------------------
    # TEST 1: Missing requested PDF
    # ----------------------------------------------

    def test_missing_pdf(self):

        print("\nTEST 1: Missing PDF")

        errors = validate_final_deliverables(
            prompt="Generate a PDF report.",
            raw_results=[],
            generated_files=[],
        )

        self.assertTrue(
            any(
                "requested PDF" in error
                for error in errors
            )
        )

        print("PASS: Missing PDF correctly detected.")


    # ----------------------------------------------
    # TEST 2: Missing requested chart
    # ----------------------------------------------

    def test_missing_chart(self):

        print("\nTEST 2: Missing chart")

        errors = validate_final_deliverables(
            prompt="Generate a bar chart.",
            raw_results=[],
            generated_files=[],
        )

        self.assertTrue(
            any(
                "requested chart" in error
                for error in errors
            )
        )

        print("PASS: Missing chart correctly detected.")


    # ----------------------------------------------
    # TEST 3: Missing chart embedding
    # ----------------------------------------------

    def test_missing_chart_embedding(self):

        print("\nTEST 3: Missing chart embedding")

        errors = validate_final_deliverables(
            prompt=(
                "Generate a bar chart and create a PDF "
                "report containing the generated chart."
            ),
            raw_results=[],
            generated_files=[],
        )

        self.assertTrue(
            any(
                "chart embedding" in error
                for error in errors
            )
        )

        print(
            "PASS: Missing chart embedding detected."
        )


    # ----------------------------------------------
    # TEST 4: Missing execution step
    # ----------------------------------------------

    def test_missing_execution_step(self):

        print("\nTEST 4: Missing execution step")

        execution_plan = [
            PlannedStep(
                agent="content",
                task="Prepare report text.",
            ),
            PlannedStep(
                agent="document",
                task="Generate PDF report.",
            ),
        ]

        execution_results = [
            AgentExecutionResult(
                step_number=1,
                agent="content",
                task="Prepare report text.",
                execution_status="completed",
                output={
                    "success": True,
                    "report_content": "Sample report.",
                },
            )
        ]

        errors = validate_execution_coverage(
            execution_plan,
            execution_results,
        )

        summary = build_execution_summary(
            execution_results,
            planned_count=len(execution_plan),
        )

        self.assertTrue(
            any(
                "step 2 is missing" in error
                for error in errors
            )
        )

        self.assertEqual(summary.total_steps, 2)
        self.assertEqual(summary.completed_steps, 1)
        self.assertEqual(summary.pending_steps, 1)

        print(
            "PASS: Missing execution step detected."
        )


    # ----------------------------------------------
    # TEST 5: Prevent false completion status
    # ----------------------------------------------

    def test_false_completion_status(self):

        print("\nTEST 5: False completion prevention")

        workflow_result = {
            "status": "completed"
        }

        summary = ExecutionSummary(
            total_steps=2,
            completed_steps=2,
            failed_steps=0,
            pending_steps=0,
        )

        validation_errors = [
            "The requested PDF report was not generated."
        ]

        status = determine_workflow_status(
            workflow_result=workflow_result,
            summary=summary,
            validation_errors=validation_errors,
        )

        self.assertEqual(
            status,
            "partially_failed",
        )

        # Simulate the original planning failure.
        # All planned steps complete, but no PDF exists.

        simulated_workflow = {
            "status": "completed",

            "execution_steps": [
                {
                    "agent": "content",
                    "task": "Prepare report text.",
                }
            ],

            "execution_results": [
                {
                    "step_number": 1,
                    "agent": "content",
                    "task": "Prepare report text.",
                    "execution_status": "completed",
                    "output": {
                        "success": True,
                        "report_content": "Sample report.",
                    },
                }
            ],
        }

        with patch(
            "app.services.task_service.run_planning_workflow",
            return_value=simulated_workflow,
        ):

            response = execute_task(
                prompt="Generate a PDF report."
            )

        self.assertFalse(response.success)

        self.assertEqual(
            response.status,
            "partially_failed",
        )

        self.assertTrue(
            any(
                "requested PDF" in error
                for error in response.errors
            )
        )

        self.assertEqual(
            response.execution_summary.completed_steps,
            1,
        )

        print(
            "PASS: False completion successfully prevented."
        )


if __name__ == "__main__":

    print("=" * 60)
    print("PromptPilot Negative Deliverable Validation Tests")
    print("=" * 60)

    unittest.main(verbosity=2)
