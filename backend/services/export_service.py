
from pathlib import Path
from datetime import datetime, timezone
import re

from xml.sax.saxutils import escape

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
)


def clean_text(value):
    """Clean text before adding it to the PDF."""

    text = str(value or "")

    replacements = {
        "\u2010": "-",
        "\u2011": "-",
        "\u2012": "-",
        "\u2013": "-",
        "\u2014": "-",
        "\u2212": "-",
        "\u00a0": " ",
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
    }

    for old, new in replacements.items():
        text = text.replace(old, new)

    return text


def normalize_quality_rating(value):
    """Convert quality ratings to a 0-100 scale."""

    try:
        rating = float(value)
    except (TypeError, ValueError):
        return None

    if not 0 <= rating <= 100:
        return None

    if rating <= 10:
        rating *= 10

    return round(rating, 2)


def normalize_text(value):
    """Normalize text for duplicate comparison."""

    text = clean_text(value).lower()
    text = re.sub(r"[^a-z0-9]+", " ", text)

    return " ".join(text.split())


def get_issue_type(issue):
    """Identify common issues reported by different analyzers."""

    title = normalize_text(issue.get("title", ""))
    description = normalize_text(issue.get("description", ""))
    text = f"{title} {description}"

    # Missing final newline
    if "final newline" in text:
        return "missing_final_newline"

    # Missing module docstring
    if (
        "module docstring" in text
        or "module level docstring" in text
        or "missing module docstr" in text
    ):
        return "missing_module_docstring"

    # Missing class docstring
    if (
        "class docstring" in text
        or "missing class docstr" in text
    ):
        return "missing_class_docstring"

    # Missing function or method docstring
    if (
        "function docstring" in text
        or "function or method docstring" in text
        or "function docstr" in text
        or "missing docstring for" in text
        or "lacks a docstring" in text
        or "does not have a docstring" in text
        or "without a docstring" in text
        or "missing function docstr" in text
    ):
        return "missing_function_docstring"

    # Too few public methods
    if "too few public methods" in text:
        return "too_few_public_methods"

    return None


def are_duplicates(first, second):
    """Check whether two findings describe the same issue."""

    first_line = first.get(
        "line",
        first.get("line_number", 0)
    )

    second_line = second.get(
        "line",
        second.get("line_number", 0)
    )

    try:
        first_line = int(first_line or 0)
        second_line = int(second_line or 0)
    except (TypeError, ValueError):
        return False

    if first_line != second_line:
        return False

    first_type = get_issue_type(first)
    second_type = get_issue_type(second)

    return (
        first_type is not None
        and first_type == second_type
    )


def remove_duplicate_findings(issues):
    """Keep detailed AI findings and remove matching static warnings."""

    unique_issues = []

    # Prioritize AI findings over static analyzer warnings.
    sorted_issues = sorted(
        issues,
        key=lambda item: (
            0 if str(item.get("source", "")).lower() == "ai"
            else 1
        )
    )

    for issue in sorted_issues:
        duplicate = any(
            are_duplicates(issue, existing)
            for existing in unique_issues
        )

        if not duplicate:
            unique_issues.append(issue)

    return unique_issues


def generate_pdf_report(review_data, report_folder):
    """Generate a PDF code review report."""

    if not isinstance(review_data, dict):
        raise ValueError("Review data must be a dictionary.")

    folder = Path(report_folder)
    folder.mkdir(parents=True, exist_ok=True)

    timestamp = datetime.now(timezone.utc).strftime(
        "%Y%m%d_%H%M%S"
    )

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

    body_style = ParagraphStyle(
        "ReportBody",
        parent=styles["BodyText"],
        fontSize=9,
        leading=13,
    )

    cell_style = ParagraphStyle(
        "TableCell",
        parent=body_style,
        fontSize=7,
        leading=9,
        wordWrap="CJK",
    )

    header_style = ParagraphStyle(
        "TableHeader",
        parent=cell_style,
        textColor=colors.white,
        fontName="Helvetica-Bold",
    )

    story = []

    # Report title
    story.append(
        Paragraph("AI Code Review Report", title_style)
    )

    generated = datetime.now(timezone.utc).strftime(
        "%d %B %Y %H:%M UTC"
    )

    story.append(
        Paragraph(f"Generated: {generated}", body_style)
    )

    story.append(Spacer(1, 15))

    # Overall summary
    summary = escape(
        clean_text(
            review_data.get(
                "overall_summary",
                "No summary available."
            )
        )
    )

    story.append(
        Paragraph("Overall Summary", heading_style)
    )

    story.append(
        Paragraph(summary, body_style)
    )

    story.append(Spacer(1, 12))

    # Quality rating
    quality = normalize_quality_rating(
        review_data.get("quality_rating")
    )

    quality_text = (
        f"{quality:g}/100"
        if quality is not None
        else "Not available"
    )

    story.append(
        Paragraph(
            f"Quality Rating: {quality_text}",
            body_style
        )
    )

    story.append(Spacer(1, 15))

    # Code strengths
    story.append(
        Paragraph("Code Strengths", heading_style)
    )

    strengths = review_data.get("strengths", [])

    if strengths:
        for strength in strengths:
            story.append(
                Paragraph(
                    f"&#8226; {escape(clean_text(strength))}",
                    body_style
                )
            )

            story.append(Spacer(1, 4))
    else:
        story.append(
            Paragraph("No strengths recorded.", body_style)
        )

    # Detected issues
    story.append(
        Paragraph("Detected Issues", heading_style)
    )

    issues = review_data.get("issues", [])
    issues = remove_duplicate_findings(issues)

    if issues:
        table_data = [[
            Paragraph("Title", header_style),
            Paragraph("Severity", header_style),
            Paragraph("Line", header_style),
            Paragraph("Description", header_style),
            Paragraph("Suggestion", header_style),
        ]]

        for issue in issues:
            table_data.append([
                Paragraph(
                    escape(clean_text(issue.get("title", ""))),
                    cell_style
                ),
                Paragraph(
                    escape(clean_text(issue.get("severity", ""))),
                    cell_style
                ),
                Paragraph(
                    escape(clean_text(issue.get("line", 0))),
                    cell_style
                ),
                Paragraph(
                    escape(clean_text(issue.get("description", ""))),
                    cell_style
                ),
                Paragraph(
                    escape(clean_text(issue.get("suggestion", ""))),
                    cell_style
                ),
            ])

        table = Table(
            table_data,
            colWidths=[
                1.15 * inch,
                0.75 * inch,
                0.4 * inch,
                2.0 * inch,
                1.9 * inch,
            ],
            repeatRows=1,
            hAlign="LEFT",
        )

        table.setStyle(TableStyle([
            (
                "BACKGROUND",
                (0, 0),
                (-1, 0),
                colors.HexColor("#1E3A8A")
            ),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 5),
            ("RIGHTPADDING", (0, 0), (-1, -1), 5),
            ("TOPPADDING", (0, 0), (-1, -1), 6),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
        ]))

        story.append(table)

    else:
        story.append(
            Paragraph("No issues recorded.", body_style)
        )

    # Suggested improvements
    story.append(
        Paragraph("Suggested Improvements", heading_style)
    )

    improvements = review_data.get("improvements", [])

    if improvements:
        for improvement in improvements:
            story.append(
                Paragraph(
                    f"&#8226; {escape(clean_text(improvement))}",
                    body_style
                )
            )

            story.append(Spacer(1, 4))
    else:
        story.append(
            Paragraph(
                "No improvements recorded.",
                body_style
            )
        )

    # Generate PDF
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
