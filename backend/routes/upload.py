
from pathlib import Path

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import jwt_required

from services.file_processor import (
    save_uploaded_file,
    read_code_file
)
from services.pipeline_service import run_code_review


upload_bp = Blueprint("upload", __name__, url_prefix="/api/uploads")


@upload_bp.post("/")
@jwt_required()
def upload_file():
    file_info = None

    try:
        uploaded_file = request.files.get("file")

        if uploaded_file is None or not uploaded_file.filename:
            return jsonify({
                "error": "Please select a file."
            }), 400

        # Validate and save using file_processor.py
        # It supports Python, JavaScript, Java, C, C++,
        # TypeScript, HTML, CSS and SQL.
        file_info = save_uploaded_file(
            uploaded_file,
            current_app.config["UPLOAD_FOLDER"]
        )

        code = read_code_file(file_info["file_path"])

        review_result = run_code_review(
            code=code,
            filename=file_info["original_filename"],
            saved_filename=file_info["saved_filename"]
        )

        return jsonify({
            "message": "File uploaded and AI code review completed successfully.",
            "file": {
                "filename": file_info["original_filename"],
                "saved_filename": file_info["saved_filename"],
                "extension": file_info["extension"]
            },
            "review": review_result
        }), 200

    except ValueError as error:
        return jsonify({
            "error": str(error)
        }), 400

    except Exception:
        current_app.logger.exception(
            "File upload and code review failed"
        )

        if file_info:
            try:
                Path(file_info["file_path"]).unlink(missing_ok=True)
            except OSError:
                current_app.logger.exception(
                    "Unable to remove uploaded file after failure"
                )

        return jsonify({
            "error": "Unable to upload file or complete code review."
        }), 500
