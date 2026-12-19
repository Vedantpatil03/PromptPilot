from app.agents.content_agent.agent import generate_content


if __name__ == "__main__":

    user_prompt = """
    Write a professional LinkedIn post announcing the successful
    completion of a Python Full Stack Development Internship.

    Keep it engaging and professional.
    Include relevant hashtags.
    """

    print("\nPromptPilot Content Generation Agent")
    print("=" * 50)

    try:
        result = generate_content(user_prompt)

        print("\nGenerated Content:\n")
        print(result)

    except Exception as error:
        print(f"\nContent Generation Error: {error}")