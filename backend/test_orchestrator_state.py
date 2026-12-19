from app.orchestrator.state import PromptPilotState


if __name__ == "__main__":

    initial_state: PromptPilotState = {
        "user_prompt": "Research AI trends and prepare a PDF report.",
        "file_path": "",
        "task_plan": {},
        "execution_steps": [],
        "current_agent": "",
        "execution_results": [],
        "final_response": "",
        "errors": [],
        "status": "initialized"
    }

    print("\nPromptPilot Shared State Test")
    print("=" * 50)

    for key, value in initial_state.items():
        print(f"{key}: {value}")

    print("\nShared state initialized successfully!")