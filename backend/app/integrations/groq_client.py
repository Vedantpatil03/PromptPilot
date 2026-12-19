
import os
from pathlib import Path

from dotenv import load_dotenv
from groq import Groq

# Locate backend/.env
BACKEND_DIR = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_DIR / ".env")

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-20b")

if not GROQ_API_KEY:
    raise ValueError(
        "GROQ_API_KEY is missing. Please check backend/.env"
    )

client = Groq(api_key=GROQ_API_KEY)


def generate_response(prompt: str) -> str:
    """Generate an AI response using Groq."""

    completion = client.chat.completions.create(
        model=GROQ_MODEL,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are PromptPilot, an intelligent AI task assistant. "
                    "Provide helpful, clear and accurate responses."
                )
            },
            {
                "role": "user",
                "content": prompt
            }
        ],
        temperature=0.5,
        max_completion_tokens=1024
    )

    return completion.choices[0].message.content or ""
