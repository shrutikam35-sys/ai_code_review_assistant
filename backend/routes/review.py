
from flask import Blueprint, jsonify, request, current_app
from flask_jwt_extended import jwt_required

from services.pipeline_service import run_code_review

review_bp = Blueprint("review", __name__, url_prefix="/api/reviews")


@review_bp.post("/")
@jwt_required()
def create_review():
    try:
        data = request.get_json(silent=True)

        if not isinstance(data, dict):
            return jsonify({"error": "Request body must be valid JSON."}), 400

        code = data.get("code", "")
        filename = data.get("filename", "submitted_code.py")

        if not isinstance(code, str) or not code.strip():
            return jsonify({"error": "Please provide source code."}), 400

        if not isinstance(filename, str) or not filename.strip():
            return jsonify({"error": "Please provide a valid filename."}), 400

        result = run_code_review(code, filename)

        return jsonify({
            "message": "Code review completed successfully.",
            "review": result
        }), 200

    except ValueError as error:
        return jsonify({"error": str(error)}), 400

    except Exception:
        current_app.logger.exception("Code review failed")
        return jsonify({
            "error": "Unable to complete code review. Please try again."
        }), 500
