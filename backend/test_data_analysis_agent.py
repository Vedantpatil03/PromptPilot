import json

from app.agents.data_analysis_agent.agent import (
    analyze_dataset,
    generate_bar_chart
)


if __name__ == "__main__":

    file_path = "uploads/sample_sales.csv"
    chart_path = "outputs/sales_chart.png"

    print("\nPromptPilot Data Analysis Agent")
    print("=" * 50)

    try:
        analysis = analyze_dataset(file_path)

        print("\nDataset Analysis:\n")
        print(json.dumps(analysis, indent=4))

        chart = generate_bar_chart(
            file_path=file_path,
            column="Sales",
            output_path=chart_path
        )

        print("\nChart generated successfully!")
        print(f"Chart location: {chart}")

    except Exception as error:
        print(f"\nData Analysis Error: {error}")