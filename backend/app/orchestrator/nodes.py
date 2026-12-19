from app.orchestrator.routing import select_agent
from app.orchestrator.state import WorkflowState


def route_request(state: WorkflowState) -> WorkflowState:
    state["agent"] = select_agent(state.get("request", ""))
    state["status"] = "routed"
    return state
