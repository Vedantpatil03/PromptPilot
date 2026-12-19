"""Content agent implementation."""
from app.integrations.groq_client import generate_response
from app.agents.content_agent.prompts import CONTENT_SYSTEM_PROMPT


def generate_content(user_prompt: str) -> str:
    """
    Generate written content using the Content Generation Agent.
    """

    if not user_prompt or not user_prompt.strip():
        raise ValueError("User prompt cannot be empty.")

    full_prompt = f"""
{CONTENT_SYSTEM_PROMPT}

USER REQUEST:
{user_prompt}

Generate the requested content.
"""

    response = generate_response(full_prompt)

    if not response or not response.strip():
        raise ValueError("Content Generation Agent returned an empty response.")

    return response.strip()
