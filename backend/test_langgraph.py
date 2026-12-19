
from pathlib import Path
from uuid import uuid4

from app.orchestrator.graph import (
    run_planning_workflow,
    collect_automation_context,
)


def main():

    folder = f"Cloud_Research_{uuid4().hex[:8]}"

    target = f"{folder}/cloud_report.txt"

    prompt = f"""
Perform these tasks in sequence:

1. Research cloud computing applications, benefits,
   limitations and use cases.

2. Prepare a concise structured summary with
   actual source references.

3. Create folder {folder} inside outputs.

4. Save the previously generated summary as
   {target} inside outputs.

5. Check whether {target} exists inside outputs.

Use separate automation steps for folder creation,
text file creation and existence checking.

Do not create a PDF.
"""

    print("PromptPilot Automation Workflow Test")

    result = run_planning_workflow(
        user_prompt=prompt,
        file_path=""
    )

    steps = result.get("execution_results", [])

    for step in steps:

        print(
            f"Step {step.get('step_number')}: "
            f"{step.get('agent')} - "
            f"{step.get('execution_status')}"
        )

        print(step.get("task"))

        if step.get("agent") == "automation":

            print(
                step.get("output", step.get("error"))
            )

    print(result.get("final_response", ""))

    path = (
        Path(__file__).resolve().parent
        / "outputs"
        / target
    )

    outputs = [
        s.get("output", {})
        for s in steps
        if s.get("agent") == "automation"
        and s.get("execution_status") == "completed"
    ]

    writes = [
        s
        for s in steps
        if s.get("agent") == "automation"
        and s.get("execution_status") == "completed"
        and s.get("output", {}).get("action")
        == "create_text_file"
        and s.get("output", {}).get("target") == target
    ]

    expected = ""

    if writes:

        index = steps.index(writes[0])

        expected = collect_automation_context({
            "execution_results": steps[:index]
        })

    saved = (
        path.read_text(encoding="utf-8")
        if path.is_file()
        else ""
    )

    checks = {

        "Workflow completed":
            result.get("status") == "completed",

        "Research completed":
            any(
                s.get("agent") == "research"
                and s.get("execution_status") == "completed"
                for s in steps
            ),

        "Folder created":
            path.parent.is_dir()
            and any(
                o.get("action") == "create_folder"
                and o.get("target") == folder
                for o in outputs
            ),

        "Text file created":
            path.is_file() and bool(writes),

        "Previous content used":
            any(
                s["output"].get("used_previous_content")
                is True
                for s in writes
            ),

        "Saved content matches previous output":
            bool(expected.strip())
            and saved == expected.replace(
                "\r\n", "\n"
            ).replace("\r", "\n"),

        "File existence verified":
            any(
                o.get("action") == "check_file_exists"
                and o.get("target") == target
                and o.get("exists") is True
                for o in outputs
            ),
    }

    print("\nAutomation Verification\n" + "=" * 60)

    for label, passed in checks.items():

        print(f"{label}: {passed}")

    print("Expected output:", path)

    passed = all(checks.values())

    print(
        "Automation workflow test PASSED!"
        if passed
        else "Automation workflow test FAILED!"
    )

    return 0 if passed else 1


if __name__ == "__main__":

    raise SystemExit(main())
