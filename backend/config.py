
import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv


BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


class Config:
    IS_DEVELOPMENT = (
        os.getenv("FLASK_ENV", "production").lower() == "development"
    )

    SECRET_KEY = os.getenv("SECRET_KEY")
    JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY")

    if not SECRET_KEY:
        raise RuntimeError(
            "SECRET_KEY is missing from environment variables."
        )

    if not JWT_SECRET_KEY:
        raise RuntimeError(
            "JWT_SECRET_KEY is missing from environment variables."
        )

    # JWT access token validity: 30 days
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(
        days=int(os.getenv("JWT_ACCESS_TOKEN_EXPIRES_DAYS", "30"))
    )

    # Database configuration
    SQLALCHEMY_DATABASE_URI = os.getenv("DATABASE_URL")

    if SQLALCHEMY_DATABASE_URI and SQLALCHEMY_DATABASE_URI.startswith(
        "postgres://"
    ):
        SQLALCHEMY_DATABASE_URI = SQLALCHEMY_DATABASE_URI.replace(
            "postgres://", "postgresql://", 1
        )

    SQLALCHEMY_TRACK_MODIFICATIONS = False

    # Upload configuration
    UPLOAD_FOLDER = os.getenv(
        "UPLOAD_FOLDER",
        str(BASE_DIR / "uploads")
    )

    MAX_CONTENT_LENGTH = 10 * 1024 * 1024

    # Report configuration
    REPORT_FOLDER = os.getenv(
        "REPORT_FOLDER",
        str(BASE_DIR / "reports")
    )

    # CORS configuration
    FRONTEND_URL = os.getenv(
        "FRONTEND_URL",
        "http://localhost:5173"
    )

    # AI configuration
    AI_API_KEY = os.getenv("AI_API_KEY")

    AI_BASE_URL = os.getenv(
        "AI_BASE_URL",
        "https://api.groq.com/openai/v1"
    )

    AI_MODEL = os.getenv(
        "AI_MODEL",
        "openai/gpt-oss-20b"
    )
