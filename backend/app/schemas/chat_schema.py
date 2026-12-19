
from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    prompt: str = Field(
        ...,
        min_length=1,
        max_length=10000,
        description="User's message or task"
    )


class ChatResponse(BaseModel):
    success: bool
    prompt: str
    response: str
    agent: str = "PromptPilot AI"
