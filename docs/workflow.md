# Workflow

1. The client sends a chat message or creates a task.
2. The API validates the request with Pydantic schemas.
3. The orchestrator selects the most appropriate specialized agent.
4. The selected agent executes tools and produces a result.
5. The result is persisted and made available through the results API.
