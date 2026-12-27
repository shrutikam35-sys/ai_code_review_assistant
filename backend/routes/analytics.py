
from flask import Blueprint, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity

from sqlalchemy import func

from extensions import db
from models.review import Review
from models.review_finding import ReviewFinding
from models.project import Project


analytics_bp = Blueprint(
    "analytics",
    __name__,
    url_prefix="/api/analytics"
)


@analytics_bp.get("/")
@jwt_required()
def get_analytics():
    try:
        user_id = int(get_jwt_identity())

        # Retrieve reviews belonging to the logged-in user.
        reviews = (
            Review.query
            .join(Project)
            .filter(Project.user_id == user_id)
            .order_by(Review.created_at.asc())
            .all()
        )

        total_reviews = len(reviews)

        # Only include available quality scores.
        scores = [
            float(review.review_score)
            for review in reviews
            if review.review_score is not None
        ]

        average_score = (
            round(sum(scores) / len(scores), 2)
            if scores else 0
        )

        highest_score = max(scores) if scores else 0
        lowest_score = min(scores) if scores else 0

        # Prepare score trend data.
        score_trend = [
            {
                "review_id": review.id,
                "filename": (
                    review.project.project_name
                    if review.project else "Unknown"
                ),
                "score": review.review_score,
                "date": (
                    review.created_at.isoformat()
                    if review.created_at else None
                )
            }
            for review in reviews
            if review.review_score is not None
        ]

        # Prepare issue statistics.
        review_ids = [review.id for review in reviews]

        findings = (
            ReviewFinding.query
            .filter(ReviewFinding.review_id.in_(review_ids))
            .all()
            if review_ids else []
        )

        total_issues = len(findings)

        category_counts = {}
        severity_counts = {}
        source_counts = {}

        for finding in findings:
            category = finding.category or "other"
            severity = finding.severity or "info"
            source = finding.source or "other"

            category_counts[category] = (
                category_counts.get(category, 0) + 1
            )

            severity_counts[severity] = (
                severity_counts.get(severity, 0) + 1
            )

            source_counts[source] = (
                source_counts.get(source, 0) + 1
            )

        # Recent review activity.
        recent_reviews = [
            {
                "review_id": review.id,
                "filename": (
                    review.project.project_name
                    if review.project else "Unknown"
                ),
                "score": review.review_score,
                "date": (
                    review.created_at.isoformat()
                    if review.created_at else None
                ),
                "findings_count": len(review.findings)
            }
            for review in sorted(
                reviews,
                key=lambda item: item.created_at,
                reverse=True
            )[:5]
        ]

        return jsonify({
            "message": "Analytics retrieved successfully.",
            "overview": {
                "total_reviews": total_reviews,
                "average_score": average_score,
                "highest_score": highest_score,
                "lowest_score": lowest_score,
                "total_issues": total_issues
            },
            "score_trend": score_trend,
            "issue_categories": category_counts,
            "issue_severity": severity_counts,
            "issue_sources": source_counts,
            "recent_reviews": recent_reviews
        }), 200

    except Exception:
        current_app.logger.exception(
            "Unable to retrieve analytics"
        )

        return jsonify({
            "error": "Unable to retrieve analytics."
        }), 500
