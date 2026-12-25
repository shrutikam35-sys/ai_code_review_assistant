from flask import Blueprint, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity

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
        return jsonify({
            "error": "Unable to retrieve review details."
        }), 500