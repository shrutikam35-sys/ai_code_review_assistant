
from pathlib import Path

from flask import Blueprint, jsonify, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db
from models.review import Review
from models.project import Project


history_bp = Blueprint(
    "history",
    __name__,
    url_prefix="/api/history"
)


@history_bp.get("/")
@jwt_required()
def get_review_history():
    try:
        user_id = int(get_jwt_identity())

        reviews = (
            Review.query
            .join(Project)
            .filter(Project.user_id == user_id)
            .order_by(Review.created_at.desc())
            .all()
        )

        return jsonify({
            "message": "Review history retrieved successfully.",
            "total_reviews": len(reviews),
            "reviews": [
                review.to_summary_dict()
                for review in reviews
            ]
        }), 200

    except Exception:
        current_app.logger.exception(
            "Unable to retrieve review history"
        )
        return jsonify({
            "error": "Unable to retrieve review history."
        }), 500


@history_bp.get("/<int:review_id>")
@jwt_required()
def get_review_details(review_id):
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

        return jsonify({
            "message": "Review details retrieved successfully.",
            "review": review.to_detail_dict()
        }), 200

    except Exception:
        current_app.logger.exception(
            "Unable to retrieve review details"
        )
        return jsonify({
            "error": "Unable to retrieve review details."
        }), 500


@history_bp.delete("/<int:review_id>")
@jwt_required()
def delete_review(review_id):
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

        project = review.project

        # Keep the physical filename before deleting the database record.
        saved_filename = None

        if project and project.upload_type == "file":
            saved_filename = project.source_url

        # Each upload creates its own Project.
        # Deleting it cascades to its Review and ReviewFinding records.
        db.session.delete(project)
        db.session.commit()

        # Delete only the exact uploaded file associated with this project.
        if saved_filename:
            upload_folder = Path(
                current_app.config["UPLOAD_FOLDER"]
            ).resolve()

            filename_path = Path(saved_filename)

            # Reject paths containing directories or traversal.
            if filename_path.name == saved_filename:
                file_path = (upload_folder / saved_filename).resolve()

                if file_path.parent == upload_folder:
                    file_path.unlink(missing_ok=True)

        return jsonify({
            "message": "Review deleted successfully.",
            "review_id": review_id
        }), 200

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "Unable to delete review"
        )

        return jsonify({
            "error": "Unable to delete review."
        }), 500
