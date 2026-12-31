
import secrets
import os
import html
import resend

from datetime import datetime, timedelta, timezone
from urllib.parse import quote

from flask import Blueprint, current_app, jsonify, request, redirect
from flask_jwt_extended import (
    create_access_token,
    get_jwt,
    get_jwt_identity,
    jwt_required,
)

from extensions import db, oauth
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
    """Send password reset email using Resend API."""

    api_key = os.getenv("RESEND_API_KEY")
    email_from = os.getenv("EMAIL_FROM")

    if not api_key or not email_from:
        raise ValueError("Resend email configuration is incomplete.")

    resend.api_key = api_key

    safe_name = html.escape(name)
    safe_link = html.escape(reset_link, quote=True)

    params = {
        "from": email_from,
        "to": [recipient],
        "subject": "Password Reset - AI Code Review Assistant",
        "html": f"""
            <h2>Hello {safe_name},</h2>
            <p>We received a request to reset your password
            for AI Code Review Assistant.</p>
            <p>Click the link below to create a new password:</p>
            <p><a href="{safe_link}">Reset Your Password</a></p>
            <p>This link expires in {ttl_minutes} minutes.</p>
            <p>If you did not request a password reset,
            please ignore this email.</p>
            <p>Regards,<br>AI Code Review Assistant Team</p>
        """,
        "text": (
            f"Hello {name},\n\n"
            f"Reset your password using this link:\n{reset_link}\n\n"
            f"This link expires in {ttl_minutes} minutes."
        ),
    }

    result = resend.Emails.send(params)

    current_app.logger.info(
        "Password reset email sent successfully. Email ID: %s",
        result["id"],
    )


# ---------------- GITHUB OAUTH ----------------

@auth_bp.get("/github")
def github_login():
    """Start GitHub OAuth login."""

    github = oauth.create_client("github")

    if not github:
        return jsonify({
            "error": "GitHub login is not configured."
        }), 503

    callback_url = current_app.config["GITHUB_CALLBACK_URL"]

    return github.authorize_redirect(callback_url)


@auth_bp.get("/github/callback")
def github_callback():
    """Handle GitHub OAuth callback and create application JWT."""

    try:
        github = oauth.create_client("github")

        if not github:
            return jsonify({
                "error": "GitHub login is not configured."
            }), 503

        github.authorize_access_token()

        github_user_response = github.get("user")
        github_user_response.raise_for_status()
        github_user = github_user_response.json()

        github_id = str(github_user.get("id", ""))

        if not github_id:
            return jsonify({
                "error": "Unable to retrieve GitHub account ID."
            }), 400

        email_response = github.get("user/emails")
        email_response.raise_for_status()
        emails = email_response.json()

        primary_email = next(
            (
                item.get("email")
                for item in emails
                if item.get("primary") and item.get("verified")
            ),
            None,
        )

        if not primary_email:
            return jsonify({
                "error": (
                    "A verified primary GitHub email is required. "
                    "Please verify an email in your GitHub settings."
                )
            }), 400

        email = primary_email.strip().lower()

        if not is_valid_email(email):
            return jsonify({
                "error": "GitHub returned an invalid email address."
            }), 400

        user = User.query.filter_by(
            github_id=github_id
        ).first()

        if not user:
            user = User.query.filter_by(
                email=email
            ).first()

            if user:
                if user.github_id and user.github_id != github_id:
                    return jsonify({
                        "error": (
                            "This email is already linked "
                            "to another GitHub account."
                        )
                    }), 409

                user.github_id = github_id

            else:
                name = (
                    github_user.get("name")
                    or github_user.get("login")
                    or "GitHub User"
                )

                user = User(
                    name=name[:120],
                    email=email,
                    github_id=github_id,
                )

                user.set_password(secrets.token_urlsafe(48))

                db.session.add(user)

            db.session.commit()

        access_token = create_access_token(
            identity=str(user.id)
        )

        frontend_url = (
            current_app.config["FRONTEND_URL"]
            .split(",")[0]
            .strip()
            .rstrip("/")
        )

        return redirect(
            f"{frontend_url}/oauth/callback"
            f"#access_token={quote(access_token)}"
        )

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "GitHub OAuth authentication failed."
        )

        frontend_url = (
            current_app.config["FRONTEND_URL"]
            .split(",")[0]
            .strip()
            .rstrip("/")
        )

        return redirect(
            f"{frontend_url}/login?error=github_login_failed"
        )


# ---------------- REGISTRATION ----------------

@auth_bp.post("/register")
def register():
    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not name or len(name) < 2:
        return jsonify({
            "error": "Name must be at least 2 characters long."
        }), 400

    if not is_valid_email(email):
        return jsonify({
            "error": "Please provide a valid email address."
        }), 400

    pw_error = validate_password(password)

    if pw_error:
        return jsonify({"error": pw_error}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({
            "error": "An account with this email already exists."
        }), 409

    user = User(name=name, email=email)
    user.set_password(password)

    db.session.add(user)
    db.session.commit()

    access_token = create_access_token(
        identity=str(user.id)
    )

    return jsonify({
        "message": "Registration successful.",
        "access_token": access_token,
        "user": user.to_dict(),
    }), 201


# ---------------- LOGIN ----------------

@auth_bp.post("/login")
def login():
    data = request.get_json(silent=True) or {}

    email = (data.get("email") or "").strip().lower()
    password = data.get("password") or ""

    if not email or not password:
        return jsonify({
            "error": "Email and password are required."
        }), 400

    user = User.query.filter_by(email=email).first()

    if not user or not user.check_password(password):
        return jsonify({
            "error": "Invalid email or password."
        }), 401

    access_token = create_access_token(
        identity=str(user.id)
    )

    return jsonify({
        "message": "Login successful.",
        "access_token": access_token,
        "user": user.to_dict(),
    })


# ---------------- LOGOUT ----------------

@auth_bp.post("/logout")
@jwt_required()
def logout():
    jti = get_jwt()["jti"]

    if not TokenBlocklist.query.filter_by(jti=jti).first():
        db.session.add(TokenBlocklist(jti=jti))
        db.session.commit()

    return jsonify({
        "message": "Logged out successfully."
    })


# ---------------- PROFILE ----------------

@auth_bp.get("/me")
@jwt_required()
def get_profile():
    user = _get_current_user()

    if not user:
        return jsonify({
            "error": "User not found."
        }), 404

    return jsonify({
        "user": user.to_dict()
    })


@auth_bp.put("/profile")
@jwt_required()
def update_profile():
    user = _get_current_user()

    if not user:
        return jsonify({
            "error": "User not found."
        }), 404

    data = request.get_json(silent=True) or {}

    name = data.get("name")
    email = data.get("email")
    current_password = data.get("current_password")
    new_password = data.get("new_password")

    if name is not None:
        cleaned_name = name.strip()

        if len(cleaned_name) < 2:
            return jsonify({
                "error": "Name must be at least 2 characters long."
            }), 400

        user.name = cleaned_name

    if email is not None:
        cleaned_email = email.strip().lower()

        if not is_valid_email(cleaned_email):
            return jsonify({
                "error": "Please provide a valid email address."
            }), 400

        existing = User.query.filter(
            User.email == cleaned_email,
            User.id != user.id,
        ).first()

        if existing:
            return jsonify({
                "error": "That email is already in use."
            }), 409

        user.email = cleaned_email

    if new_password:
        if (
            not current_password
            or not user.check_password(current_password)
        ):
            return jsonify({
                "error": "Current password is incorrect."
            }), 400

        pw_error = validate_password(new_password)

        if pw_error:
            return jsonify({
                "error": pw_error
            }), 400

        user.set_password(new_password)

    db.session.commit()

    return jsonify({
        "message": "Profile updated successfully.",
        "user": user.to_dict(),
    })


# ---------------- THEME PREFERENCE ----------------

@auth_bp.put("/theme")
@jwt_required()
def update_theme():
    """Save the logged-in user's theme preference."""

    user = _get_current_user()

    if not user:
        return jsonify({
            "error": "User not found."
        }), 404

    data = request.get_json(silent=True) or {}

    theme = (data.get("theme") or "").strip().lower()

    if theme not in ("light", "dark"):
        return jsonify({
            "error": "Theme must be either light or dark."
        }), 400

    try:
        user.theme = theme
        db.session.commit()

        return jsonify({
            "message": "Theme preference saved successfully.",
            "theme": user.theme,
        }), 200

    except Exception:
        db.session.rollback()

        current_app.logger.exception(
            "Failed to update user theme."
        )

        return jsonify({
            "error": "Unable to save theme preference."
        }), 500


# ---------------- FORGOT PASSWORD ----------------

@auth_bp.post("/forgot-password")
def forgot_password():
    data = request.get_json(silent=True) or {}

    email = (data.get("email") or "").strip().lower()

    if not is_valid_email(email):
        return jsonify({
            "error": "Please provide a valid email address."
        }), 400

    user = User.query.filter_by(email=email).first()

    response_payload = {
        "message": (
            "If an account exists for that email, "
            "a password reset link has been sent."
        )
    }

    if not user:
        return jsonify(response_payload)

    token = secrets.token_urlsafe(32)

    ttl_minutes = current_app.config.get(
        "RESET_TOKEN_EXPIRES_MINUTES", 30
    )

    user.reset_token = token
    user.reset_token_expires_at = (
        datetime.now(timezone.utc)
        + timedelta(minutes=ttl_minutes)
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

        reset_link = (
            f"{frontend_url}/reset-password?token={token}"
        )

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


# ---------------- RESET PASSWORD ----------------

@auth_bp.post("/reset-password")
def reset_password():
    data = request.get_json(silent=True) or {}

    token = (data.get("token") or "").strip()
    new_password = data.get("new_password") or ""

    if not token:
        return jsonify({
            "error": "Reset token is required."
        }), 400

    pw_error = validate_password(new_password)

    if pw_error:
        return jsonify({
            "error": pw_error
        }), 400

    user = User.query.filter_by(
        reset_token=token
    ).first()

    if not user or not user.reset_token_expires_at:
        return jsonify({
            "error": "Invalid or expired reset token."
        }), 400

    expires_at = user.reset_token_expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(
            tzinfo=timezone.utc
        )

    if datetime.now(timezone.utc) > expires_at:
        user.reset_token = None
        user.reset_token_expires_at = None

        db.session.commit()

        return jsonify({
            "error": (
                "Reset token has expired. "
                "Please request a new one."
            )
        }), 400

    user.set_password(new_password)

    user.reset_token = None
    user.reset_token_expires_at = None

    db.session.commit()

    return jsonify({
        "message": (
            "Password has been reset successfully. "
            "You can now log in."
        )
    })
