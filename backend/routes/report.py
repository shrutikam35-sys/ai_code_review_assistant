
from flask import Blueprint, jsonify, current_app, send_file
from flask_jwt_extended import jwt_required, get_jwt_identity

from models.review import Review
from models.project import Project
from services.export_service import generate_pdf_report


report_bp = Blueprint(
    "report",
    __name__,
    url_prefix="/api/reports"
)


@report_bp.get("/<int:review_id>/pdf")
@jwt_required()
def download_review_report(review_id):
    try:
        user_id = int(get_jwt_identity())

        review = (
            Review.query
            .join(Project)
            .filter(
                Review.id == review_id,
                Project.user_id == user_id
            )
            .first()
        )

        if review is None:
            return jsonify({
                "error": "Review not found."
            }), 404

        static_data = review.static_report_json or {}
        ai_review = static_data.get("ai_review", {})

        report_data = {
            "filename": review.project.project_name,

            "overall_summary": (
                review.summary or "No summary available."
            ),

            "quality_rating": review.review_score or 0,

            "strengths": ai_review.get("strengths", []),

            "issues": [
                {
                    "title": finding.issue,
                    "severity": finding.severity,
                    "line": finding.line_number or 0,
                    "description": finding.explanation or "",
                    "suggestion": finding.suggestion or "",
                    "source": finding.source or "ai"
                }
                for finding in review.findings
            ],

            "improvements": ai_review.get("improvements", [])
        }

        report_path = generate_pdf_report(
            report_data,
            current_app.config["REPORT_FOLDER"]
        )

        return send_file(
            report_path,
            as_attachment=True,
            download_name=f"code_review_{review_id}.pdf",
            mimetype="application/pdf"
        )

    except Exception:
        current_app.logger.exception(
            "PDF report generation failed"
        )

        return jsonify({
            "error": "Unable to generate PDF report."
        }), 500
