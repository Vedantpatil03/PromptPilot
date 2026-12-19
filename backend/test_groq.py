
from app.integrations.groq_client import generate_response

if __name__ == "__main__":
    prompt = "Introduce yourself as the AI assistant of PromptPilot."

    print("\nConnecting to Groq...")

    response = generate_response(prompt)

    print("\nPromptPilot AI Response:")
    print(response)
