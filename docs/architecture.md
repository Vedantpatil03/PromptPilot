# Architecture

PromptPilot uses a React/Vite client and a FastAPI service. API routes delegate
to application services, which call repositories, integrations, and the
orchestrator. The orchestrator routes requests to specialized agents and
returns a structured workflow state.
