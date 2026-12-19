from pathlib import Path

from reportlab.pdfgen import canvas

from app.agents.document_agent.agent import (
    extract_pdf_text,
    summarize_document,
    answer_document_question,
    generate_pdf_report
)


def create_sample_pdf(file_path):
    """Create a sample PDF for testing."""

    pdf = canvas.Canvas(str(file_path))

    pdf.setFont("Helvetica", 14)
    pdf.drawString(100, 750, "PromptPilot Project Overview")

    pdf.setFont("Helvetica", 11)
    pdf.drawString(
        100, 710,
        "PromptPilot is an AI-powered task execution platform."
    )
    pdf.drawString(
        100, 680,
        "It uses Python, FastAPI, Groq and MongoDB."
    )
    pdf.drawString(
        100, 650,
        "Its agents support research, document processing,"
    )
    pdf.drawString(
        100, 630,
        "content generation and data analysis."
    )

    pdf.save()


if __name__ == "__main__":

    uploads = Path("uploads")
    outputs = Path("outputs")

    uploads.mkdir(exist_ok=True)
    outputs.mkdir(exist_ok=True)

    sample_pdf = uploads / "sample_document.pdf"

    print("\nPromptPilot Document Processing Agent")
    print("=" * 50)

    try:
        # Test 1: Create sample PDF
        create_sample_pdf(sample_pdf)
        print("\n1. Sample PDF created successfully.")

        # Test 2: Extract PDF text
        extracted_text = extract_pdf_text(str(sample_pdf))

        print("\n2. Extracted Document Text:\n")
        print(extracted_text)

        # Test 3: Summarize document
        summary = summarize_document(str(sample_pdf))

        print("\n3. AI Document Summary:\n")
        print(summary)

        # Test 4: Ask a document question
        answer = answer_document_question(
            str(sample_pdf),
            "Which technologies are used in PromptPilot?"
        )

        print("\n4. Answer to Document Question:\n")
        print(answer)

        # Test 5: Generate PDF report
        report_path = generate_pdf_report(
            title="PromptPilot Document Summary",
            content=summary,
            output_path="outputs/document_summary.pdf"
        )

        print("\n5. PDF Report Generated Successfully!")
        print(f"Report location: {report_path}")

    except Exception as error:
        print(f"\nDocument Processing Error: {error}")