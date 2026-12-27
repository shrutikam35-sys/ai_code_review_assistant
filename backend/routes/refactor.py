
from flask import Blueprint, jsonify, request, current_app
from flask_jwt_extended import jwt_required, get_jwt_identity

from services.ai_service import refactor_code_with_ai


refactor_bp = Blueprint(
    "refactor",
    __name__,
    url_prefix="/api/refactor"
)


@refactor_bp.post("/")
@jwt_required()
def refactor_code():
    """Generate an AI-refactored version of submitted code."""

    try:
        data = request.get_json(silent=True) or {}

        code = data.get("code")
        language = data.get("language", "python")

        if not isinstance(code, str) or not code.strip():
            return jsonify({
                "error": "Source code is required."
            }), 400

        if len(code) > 30000:
            return jsonify({
                "error": "Code is too large. Maximum allowed size is 30000 characters."
            }), 400

        if not isinstance(language, str) or not language.strip():
            return jsonify({
                "error": "A valid programming language is required."
            }), 400

        result = refactor_code_with_ai(
            code=code,
            language=language.strip()
        )

        return jsonify({
            "message": "Code refactored successfully.",
            "result": result
        }), 200

    except ValueError as error:
        return jsonify({
            "error": str(error)
        }), 400

    except Exception:
        current_app.logger.exception(
            "AI code refactoring failed for user %s",
            get_jwt_identity()
        )

        return jsonify({
            "error": "Unable to refactor code. Please try again."
        }), 500
