
from pathlib import Path

from flask import Flask, jsonify
from werkzeug.exceptions import HTTPException

from config import Config
from extensions import bcrypt, cors, db, jwt, mail, oauth

import models  # noqa: F401 - ensures SQLAlchemy registers all tables
from models.token_blocklist import TokenBlocklist

from routes.auth import auth_bp
from routes.review import review_bp
from routes.upload import upload_bp
from routes.history import history_bp
from routes.report import report_bp
from routes.analytics import analytics_bp
from routes.refactor import refactor_bp
from routes.comparison import comparison_bp
from routes.workspaces import workspaces_bp
def create_app(config_class=Config) -> Flask:
    app = Flask(__name__)
    app.config.from_object(config_class)

    # Ensure required local directories exist
    Path(app.config["UPLOAD_FOLDER"]).mkdir(
        parents=True,
        exist_ok=True
    )

    Path(app.config["REPORT_FOLDER"]).mkdir(
        parents=True,
        exist_ok=True
    )

    if app.config["SQLALCHEMY_DATABASE_URI"].startswith("sqlite:///"):
        db_path = Path(
            app.config["SQLALCHEMY_DATABASE_URI"].replace(
                "sqlite:///", "", 1
            )
        )
        db_path.parent.mkdir(parents=True, exist_ok=True)

    # Initialize extensions
    db.init_app(app)
    jwt.init_app(app)
    bcrypt.init_app(app)
    mail.init_app(app)
    oauth.init_app(app)

    # Configure GitHub OAuth
    if (
        app.config.get("GITHUB_CLIENT_ID")
        and app.config.get("GITHUB_CLIENT_SECRET")
    ):
        oauth.register(
            name="github",
            client_id=app.config["GITHUB_CLIENT_ID"],
            client_secret=app.config["GITHUB_CLIENT_SECRET"],
            authorize_url="https://github.com/login/oauth/authorize",
            access_token_url="https://github.com/login/oauth/access_token",
            api_base_url="https://api.github.com/",
            client_kwargs={
                "scope": "read:user user:email"
            },
        )

    allowed_origins = [
        origin.strip()
        for origin in app.config["FRONTEND_URL"].split(",")
        if origin.strip()
    ]

    cors.init_app(
        app,
        resources={r"/api/*": {"origins": allowed_origins}},
        supports_credentials=True,
    )

    # JWT callbacks
    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(_jwt_header, jwt_payload) -> bool:
        jti = jwt_payload["jti"]
        return (
            TokenBlocklist.query.filter_by(jti=jti).first()
            is not None
        )

    @jwt.revoked_token_loader
    def revoked_token_callback(_jwt_header, _jwt_payload):
        return jsonify({
            "error": "Token has been revoked. Please log in again."
        }), 401

    @jwt.expired_token_loader
    def expired_token_callback(_jwt_header, _jwt_payload):
        return jsonify({
            "error": "Token has expired. Please log in again."
        }), 401

    @jwt.invalid_token_loader
    def invalid_token_callback(_error):
        return jsonify({
            "error": "Invalid authentication token."
        }), 401

    @jwt.unauthorized_loader
    def missing_token_callback(_error):
        return jsonify({
            "error": "Authentication token is required."
        }), 401

    # Global error handlers
    @app.errorhandler(413)
    def file_too_large(_error):
        max_mb = app.config["MAX_CONTENT_LENGTH"] // (1024 * 1024)

        return jsonify({
            "error": f"Upload exceeds maximum allowed size ({max_mb} MB)."
        }), 413

    @app.errorhandler(HTTPException)
    def handle_http_exception(error: HTTPException):
        return jsonify({
            "error": error.description or error.name
        }), error.code

    @app.errorhandler(Exception)
    def handle_unexpected_error(error: Exception):
        app.logger.exception("Unhandled error: %s", error)

        return jsonify({
            "error": "An unexpected server error occurred."
        }), 500

    # Health check
    @app.get("/api/health")
    def health_check():
        return jsonify({
            "status": "ok",
            "service": "AI Code Review Assistant API",
            "database": "sqlite"
            if app.config["SQLALCHEMY_DATABASE_URI"].startswith("sqlite")
            else "postgresql",
        })

    # Register blueprints
    app.register_blueprint(auth_bp)
    app.register_blueprint(review_bp)
    app.register_blueprint(upload_bp)
    app.register_blueprint(history_bp)
    app.register_blueprint(report_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(refactor_bp)
    app.register_blueprint(comparison_bp)
    app.register_blueprint(workspaces_bp)
    # Create tables automatically
    with app.app_context():
        db.create_all()

    return app


app = create_app()


if __name__ == "__main__":
    app.run(
        debug=app.config["IS_DEVELOPMENT"],
        port=5000
    )
