
import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def _normalize_database_url(url: str) -> str:
    """Convert legacy postgres:// URLs to SQLAlchemy-compatible URLs."""
    if url and url.startswith("postgres://"):
        return url.replace("postgres://", "postgresql://", 1)
    return url


class Config:
    """Application configuration for development and production."""

    # Environment
    IS_DEVELOPMENT = (
        os.getenv("FLASK_ENV", "production").lower() == "development"
    )

    # Security
    SECRET_KEY = os.getenv("SECRET_KEY")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

    if not SECRET_KEY:
        raise RuntimeError("SECRET_KEY is missing from environment variables.")

    if not JWT_SECRET_KEY:
        raise RuntimeError("JWT_SECRET_KEY is missing from environment variables.")

    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        hours=int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_HOURS", "24"))
    )

    # Database
    _raw_db_url = os.getenv("DATABASE_URL", "").strip()

    if not _raw_db_url and not IS_DEVELOPMENT:
        raise RuntimeError("DATABASE_URL must be configured in production.")

    SQLALCHEMY_DATABASE_URI = (
        _normalize_database_url(_raw_db_url)
        if _raw_db_url
        else f"sqlite:///{BASE_DIR / 'instance' / 'app.db'}"
    )

    SQLALCHEMY_TRACK_MODIFICATIONS = False
    SQLALCHEMY_ENGINE_OPTIONS = {"pool_pre_ping": True}

    # Frontend
    FRONTEND_URL = os.getenv(
        "FRONTEND_URL",
        "http://localhost:5173"
    ).rstrip("/")

    # GitHub OAuth
    GITHUB_TOKEN = os.getenv("GITHUB_TOKEN", "").strip() or None
    GITHUB_CLIENT_ID = os.getenv("GITHUB_CLIENT_ID", "").strip()
    GITHUB_CLIENT_SECRET = os.getenv("GITHUB_CLIENT_SECRET", "").strip()

    GITHUB_CALLBACK_URL = os.getenv(
        "GITHUB_CALLBACK_URL",
        "https://ai-code-review-assistant-jrxe.onrender.com/api/auth/github/callback"
    ).strip()

    # File uploads and reports
    UPLOAD_FOLDER = str(BASE_DIR / "uploads")
    REPORT_FOLDER = str(BASE_DIR / "reports")

    MAX_CONTENT_LENGTH = (
        int(os.getenv("MAX_CONTENT_LENGTH_MB", "10")) * 1024 * 1024
    )

    MAX_FILES_PER_UPLOAD = int(
        os.getenv("MAX_FILES_PER_UPLOAD", "20")
    )

    # Multi-language code upload support
    ALLOWED_EXTENSIONS = {
        "py",
        "js",
        "jsx",
        "ts",
        "tsx",
        "java",
        "c",
        "cpp",
        "html",
        "css",
        "sql",
    }

    IGNORED_DIRS = {
        "__pycache__",
        ".git",
        ".venv",
        "venv",
        "env",
        "node_modules",
        "dist",
        "build",
        ".next",
        ".pytest_cache",
        ".mypy_cache",
    }

    # AI configuration
    AI_PROVIDER = os.getenv("AI_PROVIDER", "openai")
    AI_API_KEY = os.getenv("AI_API_KEY", "")
    AI_MODEL = os.getenv("AI_MODEL", "gpt-4o-mini")
    AI_BASE_URL = os.getenv("AI_BASE_URL", "").strip() or None

    # Password reset
    RESET_TOKEN_EXPIRES_MINUTES = int(
        os.getenv("RESET_TOKEN_EXPIRES_MINUTES", "30")
    )

    # Email configuration
    MAIL_SERVER = os.getenv("MAIL_SERVER", "smtp.gmail.com")
    MAIL_PORT = int(os.getenv("MAIL_PORT", "587"))
    MAIL_USE_TLS = True
    MAIL_USE_SSL = False
    MAIL_USERNAME = os.getenv("MAIL_USERNAME", "")
    MAIL_PASSWORD = os.getenv("MAIL_PASSWORD", "")
    MAIL_DEFAULT_SENDER = os.getenv("MAIL_DEFAULT_SENDER", MAIL_USERNAME)
