from app.agents.research_agent.agent import research_topic


if __name__ == "__main__":

    query = """
    What are the latest developments in Artificial Intelligence
    and how is AI being used in different industries?
    """

    print("\nPromptPilot Research Agent")
    print("=" * 55)

    try:
        result = research_topic(
            query=query,
            max_results=5
        )

        print("\nResearch Question:")
        print(result["query"])

        print("\nAI Research Summary:\n")
        print(result["summary"])

        print("\nResearch Sources:\n")

        for source in result["sources"]:
            print(
                f'[{source["source_number"]}] '
                f'{source["title"]}'
            )
            print(f'URL: {source["url"]}\n')

        print("Total Sources:", result["total_sources"])
        print("\nResearch completed successfully!")

    except Exception as error:
        print(f"\nResearch Agent Error: {error}")