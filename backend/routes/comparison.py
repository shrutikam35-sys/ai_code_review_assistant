
from flask import Blueprint, jsonify, request, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity

from models.review import Review
from models.project import Project


comparison_bp = Blueprint(
    "comparison",
    __name__,
    url_prefix="/api/comparison"
)


def get_findings(review):
    """Convert review findings into comparable dictionaries."""
    return [
        {
            "issue": finding.issue or "",
            "severity": (finding.severity or "info").lower(),
            "category": finding.category or "best_practice",
            "explanation": finding.explanation or "",
            "suggestion": finding.suggestion or "",
            "file_name": finding.file_name,
            "line_number": finding.line_number,
        }
        for finding in review.findings
    ]


def compare_metric(old_value, new_value, lower_is_better=False):
    """Calculate the difference and improvement status of a metric."""

    if old_value is None or new_value is None:
        return {
            "previous": None,
            "current": None,
            "difference": None,
            "status": "unavailable",
        }

    difference = round(new_value - old_value, 2)

    if difference == 0:
        status = "unchanged"
    elif lower_is_better:
        status = "improved" if difference < 0 else "decreased"
    else:
        status = "improved" if difference > 0 else "decreased"

    return {
        "previous": old_value,
        "current": new_value,
        "difference": difference,
        "status": status,
    }


def get_language(review):
    """Get the programming language of a review."""
    if review.project and review.project.language:
        return review.project.language.strip().lower()

    return "unknown"


def get_comparison_metrics(old_review, new_review):
    """Build metrics while avoiding unsupported language-specific values."""

    old_language = get_language(old_review)
    new_language = get_language(new_review)

    python_metrics_supported = (
        old_language == "python" and new_language == "python"
    )

    if python_metrics_supported:
        old_pylint = old_review.pylint_score
        new_pylint = new_review.pylint_score

        old_maintainability = old_review.maintainability_index
        new_maintainability = new_review.maintainability_index

        old_complexity = old_review.cyclomatic_complexity
        new_complexity = new_review.cyclomatic_complexity

        old_functions = old_review.num_functions
        new_functions = new_review.num_functions

        old_classes = old_review.num_classes
        new_classes = new_review.num_classes
    else:
        old_pylint = new_pylint = None
        old_maintainability = new_maintainability = None
        old_complexity = new_complexity = None
        old_functions = new_functions = None
        old_classes = new_classes = None

    return {
        "quality_score": compare_metric(
            old_review.review_score,
            new_review.review_score
        ),

        "pylint_score": compare_metric(
            old_pylint,
            new_pylint
        ),

        "maintainability_index": compare_metric(
            old_maintainability,
            new_maintainability
        ),

        "cyclomatic_complexity": compare_metric(
            old_complexity,
            new_complexity,
            lower_is_better=True
        ),

        "lines_of_code": compare_metric(
            old_review.total_loc,
            new_review.total_loc
        ),

        "functions": compare_metric(
            old_functions,
            new_functions
        ),

        "classes": compare_metric(
            old_classes,
            new_classes
        ),
    }


@comparison_bp.get("/")
@jwt_required()
def compare_reviews():
    try:
        user_id = int(get_jwt_identity())

        old_review_id = request.args.get("old_review_id", type=int)
        new_review_id = request.args.get("new_review_id", type=int)

        if not old_review_id or not new_review_id:
            return jsonify({
                "error": "Both old_review_id and new_review_id are required."
            }), 400

        if old_review_id == new_review_id:
            return jsonify({
                "error": "Please select two different reviews."
            }), 400

        reviews = (
            Review.query
            .join(Project)
            .filter(
                Review.id.in_([old_review_id, new_review_id]),
                Project.user_id == user_id,
            )
            .all()
        )

        review_map = {
            review.id: review
            for review in reviews
        }

        old_review = review_map.get(old_review_id)
        new_review = review_map.get(new_review_id)

        if not old_review or not new_review:
            return jsonify({
                "error": "One or both reviews were not found."
            }), 404

        old_findings = get_findings(old_review)
        new_findings = get_findings(new_review)

        old_keys = {
            (item["issue"].strip().lower(), item["severity"])
            for item in old_findings
        }

        new_keys = {
            (item["issue"].strip().lower(), item["severity"])
            for item in new_findings
        }

        added_findings = [
            item for item in new_findings
            if (
                item["issue"].strip().lower(),
                item["severity"]
            ) not in old_keys
        ]

        resolved_findings = [
            item for item in old_findings
            if (
                item["issue"].strip().lower(),
                item["severity"]
            ) not in new_keys
        ]

        metrics = get_comparison_metrics(
            old_review,
            new_review
        )

        old_score = old_review.review_score
        new_score = new_review.review_score

        if old_score is None or new_score is None:
            overall_status = "unavailable"
        elif new_score > old_score:
            overall_status = "improved"
        elif new_score < old_score:
            overall_status = "regressed"
        else:
            overall_status = "unchanged"

        return jsonify({
            "message": "Repository reviews compared successfully.",

            "comparison": {
                "previous_review": old_review.to_summary_dict(),
                "current_review": new_review.to_summary_dict(),

                "overall_status": overall_status,

                "metrics": metrics,

                "findings": {
                    "previous_total": len(old_findings),
                    "current_total": len(new_findings),
                    "new_findings": added_findings,
                    "resolved_findings": resolved_findings,
                },
            },
        }), 200

    except Exception:
        current_app.logger.exception(
            "Unable to compare repository reviews"
        )

        return jsonify({
            "error": "Unable to compare repository reviews."
        }), 500
