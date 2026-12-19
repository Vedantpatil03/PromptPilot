"""Data analysis agent implementation."""

from pathlib import Path
from functools import wraps
from threading import RLock
from uuid import uuid4

import pandas as pd
import numpy as np
import matplotlib

matplotlib.use("Agg")

import matplotlib.pyplot as plt

# Matplotlib uses shared process state. Avoid rendering two account tasks
# concurrently in the same worker process.
_chart_lock = RLock()


def serialized_chart(function):
    @wraps(function)
    def wrapped(*args, **kwargs):
        with _chart_lock:
            return function(*args, **kwargs)
    return wrapped


SUPPORTED_EXTENSIONS = {
    ".csv",
    ".xlsx",
    ".xls"
}


# --------------------------------------------------
# 1. LOAD DATASET
# --------------------------------------------------

def load_dataset(file_path: str) -> pd.DataFrame:
    """Load a CSV or Excel dataset."""

    path = Path(file_path)

    if not path.is_file():
        raise FileNotFoundError(
            f"Dataset not found: {file_path}"
        )

    if path.suffix.lower() not in SUPPORTED_EXTENSIONS:
        raise ValueError(
            "Only CSV and Excel files are supported."
        )

    if path.suffix.lower() == ".csv":

        df = pd.read_csv(path)

    else:

        df = pd.read_excel(path)

    if df.empty:
        raise ValueError(
            "The uploaded dataset is empty."
        )

    return df


# --------------------------------------------------
# 2. GENERAL DATASET ANALYSIS
# --------------------------------------------------

def analyze_dataset(file_path: str) -> dict:
    """Generate a basic statistical analysis."""

    df = load_dataset(file_path)

    numeric_columns = df.select_dtypes(
        include=np.number
    ).columns.tolist()

    analysis = {
        "success": True,
        "analysis_type": "general_analysis",
        "file_name": Path(file_path).name,
        "total_rows": int(df.shape[0]),
        "total_columns": int(df.shape[1]),

        "column_names": df.columns.tolist(),

        "missing_values": {
            str(column): int(count)
            for column, count
            in df.isnull().sum().items()
        },

        "duplicate_rows": int(
            df.duplicated().sum()
        ),

        "numeric_columns": numeric_columns,

        "statistics": {}
    }

    if numeric_columns:

        statistics = (
            df[numeric_columns]
            .replace([np.inf, -np.inf], np.nan)
            .describe()
            .round(2)
        )

        statistics = statistics.astype(object).where(
            pd.notna(statistics),
            None
        )

        analysis["statistics"] = statistics.to_dict()

    return analysis


# --------------------------------------------------
# 3. GENERAL BAR CHART GENERATION
# --------------------------------------------------

@serialized_chart
def generate_bar_chart(
    file_path: str,
    column: str,
    output_path: str
) -> str:
    """Generate a bar chart for a numeric column."""

    df = load_dataset(file_path)

    if column not in df.columns:
        raise ValueError(
            f"Column '{column}' does not exist."
        )

    if not pd.api.types.is_numeric_dtype(df[column]):
        raise ValueError(
            "The selected column must contain numeric data."
        )

    if len(df.columns) < 2:
        raise ValueError(
            "Dataset must have at least two columns."
        )

    label_column = next(
        col for col in df.columns
        if col != column
    )

    chart_data = (
        df[[label_column, column]]
        .replace([np.inf, -np.inf], np.nan)
        .dropna()
        .head(20)
    )

    if chart_data.empty:
        raise ValueError(
            "No valid data available for chart generation."
        )

    output = Path(output_path)

    output.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    fig, ax = plt.subplots(figsize=(10, 6))

    try:

        ax.bar(
            chart_data[label_column].astype(str),
            chart_data[column],
            color="#4682B4"
        )

        ax.set_xlabel(label_column)
        ax.set_ylabel(column)
        ax.set_title(f"{column} Analysis")

        plt.setp(
            ax.get_xticklabels(),
            rotation=45,
            ha="right"
        )

        fig.tight_layout()

        fig.savefig(
            output,
            dpi=150,
            bbox_inches="tight"
        )

    finally:

        plt.close(fig)

    return str(output.resolve())


# --------------------------------------------------
# 4. TOP PRODUCTS ANALYSIS
# --------------------------------------------------

@serialized_chart
def analyze_top_products(
    file_path: str,
    group_column: str = "Product",
    value_column: str = "Sales",
    top_n: int = 5,
    *,
    output_directory: str | Path | None = None,
) -> dict:
    """
    Analyze top-performing products, calculate verified
    statistics and generate a bar chart.
    """

    df = load_dataset(file_path)

    # Validate dataset columns.

    if group_column not in df.columns:
        raise ValueError(
            f"Column '{group_column}' not found in dataset."
        )

    if value_column not in df.columns:
        raise ValueError(
            f"Column '{value_column}' not found in dataset."
        )

    if group_column == value_column:
        raise ValueError(
            "Grouping and value columns must be different."
        )

    if not pd.api.types.is_numeric_dtype(df[value_column]):
        raise ValueError(
            f"Column '{value_column}' must be numeric."
        )

    if top_n < 1:
        raise ValueError(
            "top_n must be at least 1."
        )

    # ----------------------------------------------
    # DATA CLEANING
    # ----------------------------------------------

    clean_df = df[
        [group_column, value_column]
    ].copy()

    clean_df[value_column] = (
        clean_df[value_column]
        .replace([np.inf, -np.inf], np.nan)
    )

    clean_df = clean_df.dropna(
        subset=[group_column, value_column]
    )

    if clean_df.empty:
        raise ValueError(
            "No valid records available for analysis."
        )

    # ----------------------------------------------
    # GROUP ALL PRODUCTS
    # ----------------------------------------------

    all_grouped_data = (
        clean_df
        .groupby(group_column)[value_column]
        .sum()
        .sort_values(ascending=False)
    )

    if all_grouped_data.empty:
        raise ValueError(
            "No grouped data available for analysis."
        )

    grouped_data = all_grouped_data.head(top_n)

    # ----------------------------------------------
    # VERIFIED NUMERICAL CALCULATIONS
    # ----------------------------------------------

    total_dataset_sales = float(
        all_grouped_data.sum()
    )

    total_top_products_sales = float(
        grouped_data.sum()
    )

    if not np.isfinite(total_dataset_sales):
        raise ValueError(
            "Dataset total is not a finite number."
        )

    if not np.isfinite(total_top_products_sales):
        raise ValueError(
            "Top products total is not a finite number."
        )

    total_unique_products = int(
        len(all_grouped_data)
    )

    average_product_sales = float(
        all_grouped_data.mean()
    )

    # Percentages are meaningful as contribution shares
    # when all grouped values are nonnegative.

    valid_shares = bool(
        (all_grouped_data >= 0).all()
        and total_dataset_sales > 0
    )

    top_products_contribution = (
        round(
            total_top_products_sales
            / total_dataset_sales * 100,
            2
        )
        if valid_shares
        else None
    )

    # ----------------------------------------------
    # PRODUCT-WISE VERIFIED STATISTICS
    # ----------------------------------------------

    top_products = []

    for rank, (product, sales) in enumerate(
        grouped_data.items(),
        start=1
    ):

        sales = float(sales)

        dataset_percentage = (
            round(
                sales / total_dataset_sales * 100,
                2
            )
            if valid_shares
            else None
        )

        top_products_percentage = (
            round(
                sales / total_top_products_sales * 100,
                2
            )
            if valid_shares
            and total_top_products_sales > 0
            else None
        )

        top_products.append({
            "rank": rank,
            "product": str(product),
            "total_sales": sales,
            "percentage_of_dataset_sales": (
                dataset_percentage
            ),
            "percentage_of_top_products_sales": (
                top_products_percentage
            )
        })

    # ----------------------------------------------
    # HIGHEST AND LOWEST PERFORMING PRODUCTS
    # ----------------------------------------------

    highest_product = {
        "product": str(all_grouped_data.index[0]),
        "total_sales": float(
            all_grouped_data.iloc[0]
        )
    }

    lowest_product = {
        "product": str(all_grouped_data.index[-1]),
        "total_sales": float(
            all_grouped_data.iloc[-1]
        )
    }

    sales_gap = round(
        highest_product["total_sales"]
        - lowest_product["total_sales"],
        2
    )

    # Compare the first and second ranked products.

    highest_vs_second = None

    if len(all_grouped_data) >= 2:

        first_sales = float(
            all_grouped_data.iloc[0]
        )

        second_sales = float(
            all_grouped_data.iloc[1]
        )

        highest_vs_second = {
            "first_product": str(
                all_grouped_data.index[0]
            ),

            "second_product": str(
                all_grouped_data.index[1]
            ),

            "sales_difference": round(
                first_sales - second_sales,
                2
            ),

            "percentage_difference": (
                round(
                    (first_sales - second_sales)
                    / second_sales * 100,
                    2
                )
                if second_sales > 0
                else None
            )
        }

    # ----------------------------------------------
    # CHART GENERATION
    # ----------------------------------------------

    output_dir = (
        Path(output_directory) if output_directory is not None else
        Path(__file__).resolve().parents[3] / "outputs"
    )

    if output_directory is not None and (not output_dir.is_dir() or output_dir.resolve() != output_dir):
        raise ValueError("Task output directory is unavailable.")

    output_dir.mkdir(
        parents=True,
        exist_ok=True
    )

    chart_path = (
        output_dir
        / f"top_products_chart_{uuid4().hex[:12]}.png"
    )

    fig, ax = plt.subplots(figsize=(10, 6))

    try:

        bars = ax.bar(
            grouped_data.index.astype(str),
            grouped_data.values,
            color="#4682B4"
        )

        ax.set_title(
            f"Top {len(grouped_data)} "
            f"{group_column} Groups by {value_column}",
            fontsize=15
        )

        ax.set_xlabel(group_column)
        ax.set_ylabel(value_column)

        plt.setp(
            ax.get_xticklabels(),
            rotation=30,
            ha="right"
        )

        ax.bar_label(
            bars,
            labels=[
                f"{float(value):,.2f}"
                for value in grouped_data.values
            ],
            padding=4,
            fontsize=9
        )

        ax.margins(y=0.15)

        ax.grid(
            axis="y",
            linestyle="--",
            alpha=0.3
        )

        ax.set_axisbelow(True)

        fig.tight_layout()

        fig.savefig(
            chart_path,
            dpi=150,
            bbox_inches="tight"
        )

    finally:

        plt.close(fig)

    # ----------------------------------------------
    # RETURN VERIFIED ANALYSIS
    # ----------------------------------------------

    return {
        "success": True,

        "analysis_type": "top_products",

        "file_name": Path(file_path).name,

        "group_column": group_column,

        "value_column": value_column,

        "total_records": int(len(df)),

        "valid_records": int(len(clean_df)),

        "excluded_records": int(
            len(df) - len(clean_df)
        ),

        "total_unique_products": (
            total_unique_products
        ),

        "top_n": top_n,

        "actual_top_n": len(top_products),

        "total_dataset_sales": (
            total_dataset_sales
        ),

        "total_top_products_sales": (
            total_top_products_sales
        ),

        "top_products_contribution_percentage": (
            top_products_contribution
        ),

        "average_product_sales": (
            round(average_product_sales, 2)
        ),

        "highest_performing_product": (
            highest_product
        ),

        "lowest_performing_product": (
            lowest_product
        ),

        "highest_lowest_sales_gap": sales_gap,

        "highest_vs_second": highest_vs_second,

        "top_products": top_products,

        "currency": None,

        "chart_path": str(chart_path.resolve()),

        "summary": (
            f"Analyzed {len(clean_df)} valid records "
            f"from {len(df)} total records and identified "
            f"the top {len(top_products)} groups "
            f"based on {value_column}."
        )
    }


# --------------------------------------------------
# 5. DETERMINISTIC REPORT GENERATION
# --------------------------------------------------

def generate_verified_report(analysis: dict) -> str:
    """
    Generate factual report content directly from
    verified Python calculations without LLM inference.
    """

    if not isinstance(analysis, dict):
        raise ValueError(
            "Analysis must be a dictionary."
        )

    products = analysis.get("top_products", [])

    if not products:
        raise ValueError(
            "No top products available for report generation."
        )

    group_name = analysis.get(
        "group_column",
        "Product"
    )

    value_name = analysis.get(
        "value_column",
        "Sales"
    )

    highest = analysis[
        "highest_performing_product"
    ]

    lowest = analysis[
        "lowest_performing_product"
    ]

    lines = [
        "# 1. Executive Summary",

        (
            f"The analysis of {analysis['file_name']} "
            f"identified the top {len(products)} "
            f"{group_name} groups based on {value_name}."
        ),

        (
            f"{highest['product']} recorded the "
            f"highest total {value_name} of "
            f"{highest['total_sales']:,.2f}."
        ),

        "",

        "# 2. Dataset Overview",

        f"Dataset: {analysis['file_name']}",

        f"Total records: {analysis['total_records']}",

        f"Valid records: {analysis['valid_records']}",

        (
            f"Excluded records: "
            f"{analysis['excluded_records']}"
        ),

        (
            f"Unique analyzed groups: "
            f"{analysis['total_unique_products']}"
        ),

        f"Grouping column: {group_name}",

        f"Numeric column: {value_name}",

        "Currency: Not specified in the analysis.",

        "",

        "# 3. Verified Numerical Results",

        (
            f"Total {value_name} across valid records: "
            f"{analysis['total_dataset_sales']:,.2f}"
        ),

        (
            f"Combined top {len(products)} "
            f"{value_name}: "
            f"{analysis['total_top_products_sales']:,.2f}"
        ),

        (
            f"Average {value_name} per group: "
            f"{analysis['average_product_sales']:,.2f}"
        )
    ]

    contribution = analysis.get(
        "top_products_contribution_percentage"
    )

    if contribution is not None:

        lines.append(
            f"Top {len(products)} contribution to "
            f"total {value_name}: {contribution:.2f}%"
        )

    lines.extend([
        "",
        "# 4. Top Performing Groups"
    ])

    for product in products:

        lines.append(
            f"{product['rank']}. "
            f"{product['product']} - "
            f"{product['total_sales']:,.2f}"
        )

        dataset_share = product.get(
            "percentage_of_dataset_sales"
        )

        top_share = product.get(
            "percentage_of_top_products_sales"
        )

        if dataset_share is not None:

            lines.append(
                f"Share of dataset total: "
                f"{dataset_share:.2f}%"
            )

        if top_share is not None:

            lines.append(
                f"Share of top-group total: "
                f"{top_share:.2f}%"
            )

    lines.extend([
        "",
        "# 5. Key Findings",

        (
            f"Highest performing group: "
            f"{highest['product']} "
            f"({highest['total_sales']:,.2f})."
        ),

        (
            f"Lowest performing group: "
            f"{lowest['product']} "
            f"({lowest['total_sales']:,.2f})."
        ),

        (
            f"Difference between highest and lowest: "
            f"{analysis['highest_lowest_sales_gap']:,.2f}."
        )
    ])

    comparison = analysis.get(
        "highest_vs_second"
    )

    if comparison:

        lines.append(
            f"{comparison['first_product']} recorded "
            f"{comparison['sales_difference']:,.2f} "
            f"more {value_name} than "
            f"{comparison['second_product']}."
        )

        difference = comparison.get(
            "percentage_difference"
        )

        if difference is not None:

            lines.append(
                f"This represents a "
                f"{difference:.2f}% increase "
                f"relative to "
                f"{comparison['second_product']}."
            )

    lines.extend([
        "",
        "# 6. Chart Description",

        (
            f"The generated bar chart compares the "
            f"top {len(products)} {group_name} groups "
            f"using their aggregated {value_name} values."
        ),

        (
            "The bars are arranged in descending order "
            "of the analyzed numeric values."
        ),

        "",
        "# 7. Limitations",

        (
            "The findings describe the supplied dataset "
            "and do not establish future demand, "
            "profitability or customer preferences."
        ),

        (
            "Time-based trends cannot be established "
            "from this grouped analysis alone."
        ),

        "",
        "# 8. Conclusion",

        (
            f"{highest['product']} achieved the highest "
            f"aggregated {value_name} in the analyzed data."
        ),

        (
            "All numerical findings in this report "
            "were calculated programmatically using Python."
        ),

        "",
        "Prepared by PromptPilot."
    ])

    return "\n".join(lines)
