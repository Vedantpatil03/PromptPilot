
import json

from app.agents.planning_agent.agent import create_task_plan


if __name__ == "__main__":

    user_prompt = """
    Analyze my sales Excel file, identify the top five products,
    generate a chart and prepare a PDF report.
    """

    print("\nPromptPilot Planning Agent")
    print("=" * 50)

    try:
        plan = create_task_plan(user_prompt)

        print("\nGenerated Execution Plan:\n")
        print(json.dumps(plan, indent=4))

        print("\nSelected Agents:")

        for step in plan["steps"]:
            print(
                f"Step {step['step_number']}: "
                f"{step['agent']} -> {step['task']}"
            )

    except Exception as error:
        print(f"\nPlanning Agent Error: {error}")
