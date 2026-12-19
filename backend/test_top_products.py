
from pathlib import Path
from pprint import pprint

from app.agents.data_analysis_agent.agent import analyze_top_products

BACKEND_DIR = Path(__file__).resolve().parent

file_path = BACKEND_DIR / "uploads" / "sample_sales.csv"

print("\n=== PromptPilot Top Products Analysis Test ===\n")

result = analyze_top_products(
    file_path=str(file_path),
    group_column="Product",
    value_column="Sales",
    top_n=5
)

print("Analysis Result:")
pprint(result)

print("\nTop 5 Products:")

for index, product in enumerate(result["top_products"], start=1):
    print(
        f"{index}. {product['product']} "
        f"- Sales: {product['total_sales']}"
    )

print("\nChart saved at:")
print(result["chart_path"])

print("\nTest completed successfully!")
