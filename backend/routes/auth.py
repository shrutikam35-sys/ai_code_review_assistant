
import secrets
import smtplib
import ssl
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import (
    create_access_token,
    get_jwt,
    get_jwt_identity,
    jwt_required,
)

from extensions import db
from models.token_blocklist import TokenBlocklist
from models.user import User
from utils.validators import is_valid_email, validate_password

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


def _get_current_user() -> User | None:
    user_id = get_jwt_identity()
    if user_id is None:
        return None
    return db.session.get(User, int(user_id))


def _send_reset_email(recipient, name, reset_link, ttl_minutes):
    """Send password reset email using SMTP with a connection timeout."""

    mail_server = current_app.config.get("MAIL_SERVER", "smtp.gmail.com")
    mail_port = int(current_app.config.get("MAIL_PORT", 587))
    mail_username = current_app.config.get("MAIL_USERNAME")
    mail_password = current_app.config.get("MAIL_PASSWORD")
    mail_sender = (
        current_app.config.get("MAIL_DEFAULT_SENDER") or mail_username
    )

    if not mail_username or not mail_password or not mail_sender:
        raise ValueError("SMTP email configuration is incomplete.")

    message = EmailMessage()
    message["Subject"] = "Password Reset - AI Code Review Assistant"
    message["From"] = mail_sender
    message["To"] = recipient

    message.set_content(f"""
Hello {name},

We received a request to reset your password for AI Code Review Assistant.

Click the link below to create a new password:

{reset_link}

This link expires in {ttl_minutes} minutes.

If you did not request a password reset, please ignore this email.

Regards,
AI Code Review Assistant Team
""".strip())

    use_ssl = current_app.config.get("MAIL_USE_SSL", False)
    use_tls = current_app.config.get("MAIL_USE_TLS", True)

    if use_ssl:
        with smtplib.SMTP_SSL(
            mail_server,
            mail_port,
            timeout=15,
            context=ssl.create_default_context(),
        ) as server:
            server.login(mail_username, mail_password)
            server.send_message(message)

    else:
        with smtplib.SMTP(
            mail_server,
            mail_port,
            timeout=15,
        ) as server:
            server.ehlo()

            if use_tls:
                server.starttls(context=ssl.create_default_context())
                server.ehlo()

            server.login(mail_username, mail_password)
            server.send_message(message)


@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}
    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name or len(name) < 2:
        return jsonify({"error": "Name must be at least 2 characters long."}), 400

    if not is_valid_email(email):
        return jsonify({"error": "Please provide a valid email address."}), 400

    pw_error = validate_password(password)
    if pw_error:
        return jsonify({"error": pw_error}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "An account with this email already exists."}), 409

    user = User(name=name, email=email)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    access_token = create_access_token(identity=str(user.id))

    return (
        jsonify({
            "message": "Registration successful.",
            "access_token": access_token,
            "user": user.to_dict(),
        }),
        201,
    )


@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({"error": "Email and password are required."}), 400

    user = User.query.filter_by(email=email).first()

    if not user or not user.check_password(password):
        return jsonify({"error": "Invalid email or password."}), 401

    access_token = create_access_token(identity=str(user.id))

    return jsonify({
        "message": "Login successful.",
        "access_token": access_token,
        "user": user.to_dict(),
    })


@auth_bp.post("/logout")
@jwt_required()
def logout():
    jti = get_jwt()["jti"]

    if not TokenBlocklist.query.filter_by(jti=jti).first():
        db.session.add(TokenBlocklist(jti=jti))
        db.session.commit()

    return jsonify({"message": "Logged out successfully."})


@auth_bp.get("/me")
@jwt_required()
def get_profile():
    user = _get_current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    return jsonify({"user": user.to_dict()})


@auth_bp.put("/profile")
@jwt_required()
def update_profile():
    user = _get_current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}

    name = data.get("name")
    email = data.get("email")
    current_password = data.get("current_password")
    new_password = data.get("new_password")

    if name is not None:
        cleaned_name = name.strip()

        if len(cleaned_name) < 2:
            return jsonify({"error": "Name must be at least 2 characters long."}), 400

        user.name = cleaned_name

    if email is not None:
        cleaned_email = email.strip().lower()

        if not is_valid_email(cleaned_email):
            return jsonify({"error": "Please provide a valid email address."}), 400

        existing = User.query.filter(
            User.email == cleaned_email,
            User.id != user.id,
        ).first()

        if existing:
            return jsonify({"error": "That email is already in use."}), 409

        user.email = cleaned_email

    if new_password:
        if not current_password or not user.check_password(current_password):
            return jsonify({"error": "Current password is incorrect."}), 400

        pw_error = validate_password(new_password)

        if pw_error:
            return jsonify({"error": pw_error}), 400

        user.set_password(new_password)

    db.session.commit()

    return jsonify({
        "message": "Profile updated successfully.",
        "user": user.to_dict(),
    })


@auth_bp.post("/forgot-password")
def forgot_password():
    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()

    if not is_valid_email(email):
        return jsonify({"error": "Please provide a valid email address."}), 400

    user = User.query.filter_by(email=email).first()

    response_payload = {
        "message": "If an account exists for that email, a password reset link has been sent."
    }

    if not user:
        return jsonify(response_payload)

    token = secrets.token_urlsafe(32)

    ttl_minutes = current_app.config.get(
        "RESET_TOKEN_EXPIRES_MINUTES", 30
    )

    user.reset_token = token
    user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=ttl_minutes
    )
    db.session.commit()

    if current_app.config.get("IS_DEVELOPMENT"):
        response_payload["reset_token"] = token
        response_payload["expires_in_minutes"] = ttl_minutes
        return jsonify(response_payload)

    try:
        frontend_url = (
            current_app.config["FRONTEND_URL"]
            .split(",")[0]
            .strip()
            .rstrip("/")
        )

        reset_link = f"{frontend_url}/reset-password?token={token}"

        _send_reset_email(
            recipient=user.email,
            name=user.name,
            reset_link=reset_link,
            ttl_minutes=ttl_minutes,
        )

        current_app.logger.info(
            "Password reset email sent successfully."
        )

    except Exception:
        current_app.logger.exception(
            "Failed to send password reset email."
        )

        user.reset_token = None
        user.reset_token_expires_at = None
        db.session.commit()

    return jsonify(response_payload)


@auth_bp.post("/reset-password")
def reset_password():
    data = request.get_json(silent=True) or {}

    token = (data.get("token") or "").strip()
    new_password = data.get("new_password") or ""

    if not token:
        return jsonify({"error": "Reset token is required."}), 400

    pw_error = validate_password(new_password)

    if pw_error:
        return jsonify({"error": pw_error}), 400

    user = User.query.filter_by(reset_token=token).first()

    if not user or not user.reset_token_expires_at:
        return jsonify({"error": "Invalid or expired reset token."}), 400

    expires_at = user.reset_token_expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if datetime.now(timezone.utc) > expires_at:
        user.reset_token = None
        user.reset_token_expires_at = None
        db.session.commit()

        return jsonify({
            "error": "Reset token has expired. Please request a new one."
        }), 400

    user.set_password(new_password)
    user.reset_token = None
    user.reset_token_expires_at = None
    db.session.commit()

    return jsonify({
        "message": "Password has been reset successfully. You can now log in."
    })
