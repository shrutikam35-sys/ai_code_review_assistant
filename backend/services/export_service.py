
from pathlib import Path
from datetime import datetime, timezone
import json

from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    Table,
    TableStyle,
    PageBreak,
)


def generate_pdf_report(review_data, report_folder):
    """
    Generate a PDF code review report.

    review_data should be a dictionary containing
    the review summary and analysis results.
    """

    if not isinstance(review_data, dict):
        raise ValueError("Review data must be a dictionary.")

    folder = Path(report_folder)
    folder.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
    report_path = folder / f"code_review_{timestamp}.pdf"

    styles = getSampleStyleSheet()

    title_style = ParagraphStyle(
        "ReportTitle",
        parent=styles["Title"],
        alignment=TA_CENTER,
        fontSize=20,
        textColor=colors.HexColor("#1E3A8A"),
        spaceAfter=20,
    )

    heading_style = ParagraphStyle(
        "SectionHeading",
        parent=styles["Heading2"],
        textColor=colors.HexColor("#1E40AF"),
        spaceBefore=12,
        spaceAfter=8,
    )

    body_style = styles["BodyText"]

    story = []

    story.append(Paragraph(
        "AI Code Review Report",
        title_style
    ))

    story.append(Paragraph(
        f"Generated: {datetime.now(timezone.utc).strftime('%d %B %Y %H:%M UTC')}",
        body_style
    ))

    story.append(Spacer(1, 15))

    summary = review_data.get("overall_summary", "No summary available.")
    story.append(Paragraph("Overall Summary", heading_style))
    story.append(Paragraph(str(summary), body_style))

    story.append(Spacer(1, 12))

    quality = review_data.get("quality_rating", "Not available")

    story.append(Paragraph(
        f"Quality Rating: {quality}/10",
        body_style
    ))

    story.append(Spacer(1, 15))

    # Strengths
    story.append(Paragraph("Code Strengths", heading_style))

    strengths = review_data.get("strengths", [])

    if strengths:
        for strength in strengths:
            story.append(Paragraph(
                f"• {str(strength)}",
                body_style
            ))
            story.append(Spacer(1, 4))
    else:
        story.append(Paragraph(
            "No strengths recorded.",
            body_style
        ))

    # Issues
    story.append(Paragraph("Detected Issues", heading_style))

    issues = review_data.get("issues", [])

    if issues:
        table_data = [
            ["Title", "Severity", "Line", "Description", "Suggestion"]
        ]

        for issue in issues:
            table_data.append([
                Paragraph(str(issue.get("title", "")), body_style),
                str(issue.get("severity", "")),
                str(issue.get("line", 0)),
                Paragraph(str(issue.get("description", "")), body_style),
                Paragraph(str(issue.get("suggestion", "")), body_style),
            ])

        table = Table(
            table_data,
            colWidths=[
                1.1 * inch,
                0.7 * inch,
                0.4 * inch,
                2.0 * inch,
                2.0 * inch,
            ],
            repeatRows=1,
        )

        table.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1E3A8A")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("FONTSIZE", (0, 0), (-1, -1), 7),
            ("PADDING", (0, 0), (-1, -1), 5),
        ]))

        story.append(table)

    else:
        story.append(Paragraph(
            "No issues recorded.",
            body_style
        ))

    # Improvements
    story.append(Paragraph("Suggested Improvements", heading_style))

    improvements = review_data.get("improvements", [])

    if improvements:
        for improvement in improvements:
            story.append(Paragraph(
                f"• {str(improvement)}",
                body_style
            ))
            story.append(Spacer(1, 4))
    else:
        story.append(Paragraph(
            "No improvements recorded.",
            body_style
        ))

    document = SimpleDocTemplate(
        str(report_path),
        pagesize=A4,
        rightMargin=0.5 * inch,
        leftMargin=0.5 * inch,
        topMargin=0.5 * inch,
        bottomMargin=0.5 * inch,
    )

    document.build(story)

    return str(report_path)
