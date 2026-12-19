"""Regression tests for generated text handoff. No LLM calls or DB writes."""

import json
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from app.agents.automation_agent import agent
from app.core import task_workspace
from app.core.task_workspace import TaskWorkspace


class TestAutomationHandoff(TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        root = Path(temporary.name).resolve()
        patches = (
            patch.object(task_workspace, "UPLOAD_ROOT", root / "uploads"),
            patch.object(task_workspace, "OUTPUT_ROOT", root / "outputs"),
        )
        for override in patches:
            override.start()
            self.addCleanup(override.stop)
        self.workspace = TaskWorkspace(
            "11111111-1111-4111-8111-111111111111", "a" * 32
        )
        self.workspace.create()
        self.target = self.workspace.output_dir / "notes.txt"

    def run_action(self, *, content="", previous="", use_previous=False,
                   directory="outputs", target="notes.txt"):
        response = {
            "action": "create_text_file",
            "directory": directory,
            "target": target,
            "content": content,
            "use_previous_content": use_previous,
            "message": "",
        }
        with patch.object(agent, "generate_response", return_value=json.dumps(response)) as model:
            result = agent.execute_automation_task(
                "Create notes.txt with the requested content.",
                previous_content=previous,
                workspace=self.workspace,
            )
            expected = "yes" if previous.strip() else "no"
            self.assertIn(
                f"Previous agent content is available: {expected}.",
                model.call_args.args[0],
            )
            # No need to send the actual previous output to the action parser.
            if previous:
                self.assertNotIn(previous, model.call_args.args[0])
        return result

    def test_direct_blank_text_is_rejected_before_creation(self):
        for blank in ("", " \t\n"):
            with self.subTest(blank=repr(blank)):
                with self.assertRaisesRegex(ValueError, "cannot be empty"):
                    agent.create_text_file(
                        "outputs", "notes.txt", blank, workspace=self.workspace
                    )
                self.assertFalse(self.target.exists())

    def test_blank_action_with_no_previous_output_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "cannot be empty"):
            self.run_action()
        self.assertFalse(self.target.exists())

    def test_missing_use_previous_flag_recovers_real_content(self):
        previous = "Exact prepared text from Content Agent.\nSecond paragraph."
        result = self.run_action(previous=previous, use_previous=False)
        self.assertTrue(result["success"])
        self.assertTrue(result["used_previous_content"])
        self.assertEqual(self.target.read_text(encoding="utf-8"), previous)
        self.assertGreater(result["file_size_bytes"], 0)

    def test_whitespace_action_recovers_real_content(self):
        result = self.run_action(content=" \n", previous="Actual report.")
        self.assertTrue(result["used_previous_content"])
        self.assertEqual(self.target.read_text(encoding="utf-8"), "Actual report.")

    def test_explicit_previous_output_uses_actual_text(self):
        result = self.run_action(
            content="Model approximation.", previous="Verified agent text.",
            use_previous=True,
        )
        self.assertTrue(result["used_previous_content"])
        self.assertEqual(self.target.read_text(encoding="utf-8"), "Verified agent text.")

    def test_explicit_previous_output_missing_is_rejected(self):
        with self.assertRaisesRegex(ValueError, "No previously generated content"):
            self.run_action(content="Do not use this.", use_previous=True)
        self.assertFalse(self.target.exists())

    def test_explicit_literal_text_is_not_overwritten(self):
        result = self.run_action(content="Requested literal.", previous="Other content.")
        self.assertFalse(result["used_previous_content"])
        self.assertEqual(self.target.read_text(encoding="utf-8"), "Requested literal.")

    def test_creation_in_uploads_remains_forbidden(self):
        with self.assertRaisesRegex(ValueError, "outputs directory"):
            self.run_action(previous="Actual content.", directory="uploads")
        self.assertFalse((self.workspace.upload_dir / "notes.txt").exists())

    def test_workspace_path_traversal_remains_forbidden(self):
        with self.assertRaises(ValueError):
            self.run_action(previous="Actual content.", target="../other-user.txt")
        self.assertFalse((self.workspace.output_dir.parent / "other-user.txt").exists())

    def test_scoped_fallback_file_is_registered(self):
        from app.services.task_service import collect_generated_files
        result = self.run_action(previous="Prepared and saved text.")
        raw_results = [{
            "agent": "automation", "execution_status": "completed", "output": result,
        }]
        files = collect_generated_files(raw_results, workspace=self.workspace)
        self.assertEqual(len(files), 1)
        self.assertEqual(files[0].file_name, "notes.txt")
        self.assertGreater(files[0].file_size_bytes, 0)
        self.assertEqual(
            files[0].download_url,
            f"/api/v1/files/download/{self.workspace.task_id}/notes.txt",
        )


class TestPromptPilotReference(TestCase):
    def test_general_content_agent_receives_public_product_facts(self):
        from app.orchestrator import graph
        state = {
            "user_prompt": "Introduce PromptPilot and its six agents.",
            "execution_results": [],
        }
        step = {"task": "Prepare a short introduction."}
        with patch.object(graph, "generate_content", return_value="PromptPilot coordinates six agents.") as model:
            result = graph.execute_content_generation(state, step)
        prompt = model.call_args.args[0]
        self.assertIn("PUBLIC APPLICATION REFERENCE", prompt)
        for name in ("Planning Agent", "Research Agent", "Data Analysis Agent",
                     "Content Agent", "Document Agent", "Automation Agent"):
            self.assertIn(name, prompt)
        self.assertTrue(result["success"])
        self.assertEqual(result["report_content"], "PromptPilot coordinates six agents.")
