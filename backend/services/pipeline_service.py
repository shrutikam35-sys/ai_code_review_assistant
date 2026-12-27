
import ast
import tempfile
import os
import html
import resend

from pathlib import Path
from flask import current_app
from flask_jwt_extended import get_jwt_identity

from extensions import db
from models.project import Project
from models.review import Review
from models.review_finding import ReviewFinding
from models.user import User

from services.pylint_service import analyze_python_code
from services.bandit_service import analyze_security
from services.radon_service import analyze_complexity

from services.ai_service import (
    review_code_with_ai,
    detect_language
)

from services.documentation_service import generate_documentation


PYTHON_EXTENSION = ".py"


def _get_severity(value):
    severity = str(value or "info").lower()

    if severity in {"critical", "high", "medium", "low", "info"}:
        return severity

    return "info"


def _send_review_completion_email(user, result):
    """Send an email after successful code review completion."""

    api_key = os.getenv("RESEND_API_KEY")
    email_from = os.getenv("EMAIL_FROM")

    if not api_key or not email_from:
        current_app.logger.warning(
            "Review notification email skipped: "
            "Resend configuration is incomplete."
        )
        return

    try:
        resend.api_key = api_key

        safe_name = html.escape(user.name or "User")
        safe_filename = html.escape(result["filename"])
        safe_language = html.escape(result["language"])
        quality_score = result["code_quality_score"]

        params = {
            "from": email_from,
            "to": [user.email],
            "subject": "Code Review Completed - AI Code Review Assistant",
            "html": f"""
                <h2>Hello {safe_name},</h2>

                <p>Your code review has been completed successfully!</p>

                <h3>Review Details</h3>

                <p><strong>File Name:</strong> {safe_filename}</p>

                <p><strong>Programming Language:</strong>
                {safe_language}</p>

                <p><strong>Quality Score:</strong>
                {quality_score}/100</p>

                <p>Your AI code analysis and documentation
                are now available in your dashboard.</p>

                <p>Thank you for using AI Code Review Assistant.</p>

                <p>Regards,<br>
                AI Code Review Assistant Team</p>
            """,
            "text": (
                f"Hello {user.name or 'User'},\n\n"
                "Your code review has been completed successfully!\n\n"
                f"File Name: {result['filename']}\n"
                f"Programming Language: {result['language']}\n"
                f"Quality Score: {quality_score}/100\n\n"
                "Your AI code analysis and documentation "
                "are now available in your dashboard.\n\n"
                "Regards,\n"
                "AI Code Review Assistant Team"
            )
        }

        response = resend.Emails.send(params)

        current_app.logger.info(
            "Code review completion email sent. Email ID: %s",
            response.get("id")
        )

    except Exception:
        # Email failure must not undo a completed code review.
        current_app.logger.exception(
            "Failed to send code review completion email."
        )


def normalize_ai_rating(ai_results):
    """Normalize AI quality rating to a 0-100 scale."""

    rating = ai_results.get("quality_rating")

    try:
        rating = float(rating)
    except (TypeError, ValueError):
        return ai_results

    if 0 <= rating <= 10:
        rating *= 10

    rating = max(0, min(100, rating))
    ai_results["quality_rating"] = round(rating, 2)

    return ai_results


def calculate_code_metrics(code, extension):
    """Calculate source code metrics supported for the language."""

    lines = code.splitlines()
    total_loc = len(lines)

    num_functions = None
    num_classes = None
    avg_function_length = None

    if extension == PYTHON_EXTENSION:
        num_functions = 0
        num_classes = 0
        avg_function_length = 0.0

        try:
            tree = ast.parse(code)

            functions = [
                node for node in ast.walk(tree)
                if isinstance(
                    node,
                    (ast.FunctionDef, ast.AsyncFunctionDef)
                )
            ]

            classes = [
                node for node in ast.walk(tree)
                if isinstance(node, ast.ClassDef)
            ]

            num_functions = len(functions)
            num_classes = len(classes)

            function_lengths = [
                node.end_lineno - node.lineno + 1
                for node in functions
                if node.end_lineno is not None
            ]

            if function_lengths:
                avg_function_length = (
                    sum(function_lengths) / len(function_lengths)
                )

        except SyntaxError:
            pass

    return {
        "total_loc": total_loc,
        "num_functions": num_functions,
        "num_classes": num_classes,
        "avg_function_length": avg_function_length
    }


def calculate_code_quality_score(
    pylint_results,
    bandit_results,
    radon_results,
    ai_results
):
    """Calculate an overall code quality score out of 100."""

    score = 100.0

    pylint_score = pylint_results.get("score")

    if pylint_score is not None:
        score = (
            score * 0.70
            + float(pylint_score) * 0.30
        )

    security_issues = bandit_results.get("issues", [])

    for issue in security_issues:
        severity = str(
            issue.get("severity", "")
        ).lower()

        if severity == "high":
            score -= 15
        elif severity == "medium":
            score -= 8
        elif severity == "low":
            score -= 3

    complexity_blocks = radon_results.get("complexity", [])

    if complexity_blocks:
        average_complexity = (
            sum(
                item.get("complexity", 0)
                for item in complexity_blocks
            ) / len(complexity_blocks)
        )

        if average_complexity > 15:
            score -= 15
        elif average_complexity > 10:
            score -= 10
        elif average_complexity > 5:
            score -= 5

    ai_rating = ai_results.get("quality_rating")

    if ai_rating is not None:
        score = (
            score * 0.50
            + float(ai_rating) * 0.50
        )

    return round(max(0, min(100, score)), 2)


def run_code_review(
    code,
    filename="submitted_code.py",
    save_to_database=True,
    saved_filename=None
):
    """Run multi-language code analysis, AI review and documentation."""

    if not isinstance(code, str) or not code.strip():
        raise ValueError("Please provide valid source code.")

    if len(code) > 30000:
        raise ValueError("Source code is too large for review.")

    extension = Path(filename).suffix.lower()

    if not extension:
        raise ValueError("Filename must have a file extension.")

    language = detect_language(filename)

    if language == "Unknown":
        raise ValueError("Unsupported programming language.")

    pylint_results = {}
    bandit_results = {}
    radon_results = {}

    code_metrics = calculate_code_metrics(code, extension)

    # Python-specific static analysis.
    if extension == PYTHON_EXTENSION:
        with tempfile.TemporaryDirectory(
            prefix="ai_code_review_"
        ) as temp_dir:

            temp_file = Path(temp_dir) / "submitted_code.py"
            temp_file.write_text(code, encoding="utf-8")

            pylint_results = analyze_python_code(temp_file)
            bandit_results = analyze_security(temp_file)
            radon_results = analyze_complexity(temp_file)

    # AI code review.
    ai_results = review_code_with_ai(
        code=code,
        pylint_results=pylint_results,
        bandit_results=bandit_results,
        radon_results=radon_results,
        language=language
    )

    if not isinstance(ai_results, dict):
        raise ValueError("Invalid AI review response.")

    ai_results = normalize_ai_rating(ai_results)

    # Generate documentation.
    documentation = generate_documentation(
        code=code,
        filename=filename
    )

    # Calculate overall score.
    code_quality_score = calculate_code_quality_score(
        pylint_results=pylint_results,
        bandit_results=bandit_results,
        radon_results=radon_results,
        ai_results=ai_results
    )

    result = {
        "filename": filename,
        "language": language,
        "code_quality_score": code_quality_score,
        "static_analysis": {
            "pylint": pylint_results,
            "bandit": bandit_results,
            "radon": radon_results
        },
        "code_metrics": code_metrics,
        "ai_review": ai_results,
        "documentation": documentation,
        "status": "completed"
    }

    if save_to_database:
        user_id = get_jwt_identity()

        if user_id is None:
            raise ValueError("Please log in before saving a review.")

        user = db.session.get(User, int(user_id))

        if not user:
            raise ValueError("User account not found.")

        project = Project(
            user_id=int(user_id),
            project_name=filename,
            upload_type="file" if saved_filename else "snippet",
            source_url=saved_filename,
            language=extension.lstrip(".")
        )

        db.session.add(project)
        db.session.flush()

        pylint_score = pylint_results.get("score")
        complexity_blocks = radon_results.get("complexity", [])
        maintainability_blocks = radon_results.get("maintainability", [])

        average_complexity = (
            sum(
                item.get("complexity", 0)
                for item in complexity_blocks
            ) / len(complexity_blocks)
            if complexity_blocks else 0
        )

        average_maintainability = (
            sum(
                item.get("mi", 0)
                for item in maintainability_blocks
            ) / len(maintainability_blocks)
            if maintainability_blocks else 0
        )

        review = Review(
            project_id=project.id,
            status="completed",
            review_score=code_quality_score,
            summary=ai_results.get("overall_summary"),
            pylint_score=pylint_score,
            maintainability_index=average_maintainability,
            cyclomatic_complexity=average_complexity,
            total_loc=code_metrics["total_loc"],
            num_functions=code_metrics["num_functions"] or 0,
            num_classes=code_metrics["num_classes"] or 0,
            avg_function_length=code_metrics["avg_function_length"] or 0,
            static_report_json={
                "static_analysis": result["static_analysis"],
                "code_metrics": code_metrics,
                "ai_review": ai_results,
                "code_quality_score": code_quality_score,
                "language": language
            },
            documentation_json=documentation
        )

        db.session.add(review)
        db.session.flush()

        findings = []

        for issue in ai_results.get("issues", []):
            findings.append(
                ReviewFinding(
                    review_id=review.id,
                    source="ai",
                    category="best_practice",
                    severity=_get_severity(issue.get("severity")),
                    issue=str(
                        issue.get("title", "AI detected issue")
                    )[:300],
                    explanation=issue.get("description", ""),
                    suggestion=issue.get("suggestion", ""),
                    file_name=filename,
                    line_number=issue.get("line", 0)
                )
            )

        for issue in pylint_results.get("issues", []):
            findings.append(
                ReviewFinding(
                    review_id=review.id,
                    source="pylint",
                    category="style",
                    severity="low",
                    issue=str(
                        issue.get("symbol") or "Pylint issue"
                    )[:300],
                    explanation=issue.get("message", ""),
                    suggestion="Review and correct this Pylint warning.",
                    file_name=filename,
                    line_number=issue.get("line", 0)
                )
            )

        for issue in bandit_results.get("issues", []):
            findings.append(
                ReviewFinding(
                    review_id=review.id,
                    source="bandit",
                    category="security",
                    severity=_get_severity(issue.get("severity")),
                    issue=str(
                        issue.get("test_id") or "Security issue"
                    )[:300],
                    explanation=issue.get("message", ""),
                    suggestion=(
                        "Review this security finding and apply "
                        "a safe fix."
                    ),
                    file_name=filename,
                    line_number=issue.get("line", 0)
                )
            )

        if findings:
            db.session.add_all(findings)

        # Save the review before attempting to send the email.
        db.session.commit()

        result["project_id"] = project.id
        result["review_id"] = review.id

        # Send completion notification after successful database commit.
        _send_review_completion_email(user, result)

    return result
