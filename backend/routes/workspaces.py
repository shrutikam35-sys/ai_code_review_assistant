
import hashlib
import html
import os
import secrets

from datetime import datetime, timedelta, timezone

import resend

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import jwt_required, get_jwt_identity

from extensions import db
from models.user import User
from models.project import Project
from models.workspace import (
    Workspace,
    WorkspaceMember,
    WorkspaceInvitation,
    WorkspaceProject,
)
from utils.validators import is_valid_email


workspaces_bp = Blueprint(
    "workspaces",
    __name__,
    url_prefix="/api/workspaces"
)


def _current_user():
    user_id = get_jwt_identity()

    if user_id is None:
        return None

    return db.session.get(User, int(user_id))


def _get_membership(workspace_id, user_id):
    return WorkspaceMember.query.filter_by(
        workspace_id=workspace_id,
        user_id=user_id
    ).first()


def _can_manage_workspace(member):
    return member and member.role in ("owner", "admin")


def _send_workspace_invitation_email(
    recipient,
    name,
    workspace_name,
    invitation_link
):
    api_key = os.getenv("RESEND_API_KEY")
    email_from = os.getenv("EMAIL_FROM")

    if not api_key or not email_from:
        raise ValueError("Resend email configuration is incomplete.")

    resend.api_key = api_key

    safe_name = html.escape(name or "User")
    safe_workspace = html.escape(workspace_name)
    safe_link = html.escape(invitation_link, quote=True)

    params = {
        "from": email_from,
        "to": [recipient],
        "subject": f"Invitation to join {workspace_name}",
        "html": f"""
            <h2>Hello {safe_name},</h2>
            <p>You have been invited to join the workspace
            <strong>{safe_workspace}</strong>.</p>
            <p>
                <a href="{safe_link}">Accept Workspace Invitation</a>
            </p>
            <p>This invitation expires in 7 days.</p>
            <p>AI Code Review Assistant Team</p>
        """,
        "text": (
            f"Hello {name},\n\n"
            f"You have been invited to join {workspace_name}.\n"
            f"Accept the invitation here:\n{invitation_link}\n\n"
            "This invitation expires in 7 days."
        )
    }

    return resend.Emails.send(params)


# ---------------- CREATE WORKSPACE ----------------

@workspaces_bp.post("/")
@jwt_required()
def create_workspace():
    user = _current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}

    name = (data.get("name") or "").strip()
    description = (data.get("description") or "").strip()

    if len(name) < 2 or len(name) > 150:
        return jsonify({
            "error": "Workspace name must contain 2 to 150 characters."
        }), 400

    if len(description) > 2000:
        return jsonify({
            "error": "Description cannot exceed 2000 characters."
        }), 400

    try:
        workspace = Workspace(
            name=name,
            description=description or None,
            owner_id=user.id
        )

        db.session.add(workspace)
        db.session.flush()

        owner_membership = WorkspaceMember(
            workspace_id=workspace.id,
            user_id=user.id,
            role="owner"
        )

        db.session.add(owner_membership)
        db.session.commit()

        return jsonify({
            "message": "Workspace created successfully.",
            "workspace": workspace.to_dict()
        }), 201

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Workspace creation failed.")

        return jsonify({
            "error": "Unable to create workspace."
        }), 500


# ---------------- LIST WORKSPACES ----------------

@workspaces_bp.get("/")
@jwt_required()
def list_workspaces():
    user = _current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    memberships = WorkspaceMember.query.filter_by(
        user_id=user.id
    ).all()

    workspaces = [
        membership.workspace.to_dict()
        for membership in memberships
        if membership.workspace
    ]

    return jsonify({
        "total_workspaces": len(workspaces),
        "workspaces": workspaces
    }), 200


# ---------------- WORKSPACE DETAILS ----------------

@workspaces_bp.get("/<int:workspace_id>")
@jwt_required()
def get_workspace(workspace_id):
    user = _current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    membership = _get_membership(workspace_id, user.id)

    if not membership:
        return jsonify({
            "error": "Workspace not found or access denied."
        }), 404

    workspace = membership.workspace

    return jsonify({
        "workspace": workspace.to_dict(),
        "current_user_role": membership.role,
        "members": [
            member.to_dict()
            for member in workspace.members
        ]
    }), 200


# ---------------- INVITE MEMBER ----------------

@workspaces_bp.post("/<int:workspace_id>/invitations")
@jwt_required()
def invite_member(workspace_id):
    user = _current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    membership = _get_membership(workspace_id, user.id)

    if not _can_manage_workspace(membership):
        return jsonify({
            "error": "Only workspace owners and admins can invite members."
        }), 403

    workspace = membership.workspace

    data = request.get_json(silent=True) or {}
    email = (data.get("email") or "").strip().lower()

    if not is_valid_email(email):
        return jsonify({
            "error": "Please provide a valid email address."
        }), 400

    if email == user.email.lower():
        return jsonify({
            "error": "You are already a member of this workspace."
        }), 409

    invited_user = User.query.filter_by(email=email).first()

    if not invited_user:
        return jsonify({
            "error": (
                "This email is not registered. "
                "Ask the user to create an account first."
            )
        }), 404

    if _get_membership(workspace_id, invited_user.id):
        return jsonify({
            "error": "This user is already a workspace member."
        }), 409

    existing_invitation = WorkspaceInvitation.query.filter_by(
        workspace_id=workspace_id,
        email=email,
        status="pending"
    ).first()

    if existing_invitation:
        expires_at = existing_invitation.expires_at

        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)

        if expires_at > datetime.now(timezone.utc):
            return jsonify({
                "error": (
                    "A pending invitation already exists for this email."
                )
            }), 409

        existing_invitation.status = "expired"

    token = secrets.token_urlsafe(32)
    token_hash = hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()

    invitation = WorkspaceInvitation(
        workspace_id=workspace.id,
        email=email,
        invited_by_id=user.id,
        token_hash=token_hash,
        status="pending",
        expires_at=datetime.now(timezone.utc) + timedelta(days=7)
    )

    try:
        db.session.add(invitation)
        db.session.commit()

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Invitation creation failed.")

        return jsonify({
            "error": "Unable to create workspace invitation."
        }), 500

    frontend_url = (
        current_app.config["FRONTEND_URL"]
        .split(",")[0]
        .strip()
        .rstrip("/")
    )

    invitation_link = (
        f"{frontend_url}/workspace-invitations/accept"
        f"?token={token}"
    )

    email_enabled = os.getenv(
        "WORKSPACE_INVITATION_EMAIL_ENABLED",
        "true"
    ).strip().lower() == "true"

    if not email_enabled:
        return jsonify({
            "message": (
                "Invitation created successfully. "
                "Share the invitation link with the invited user."
            ),
            "invitation": invitation.to_dict(),
            "invitation_link": invitation_link
        }), 201

    try:
        _send_workspace_invitation_email(
            recipient=invited_user.email,
            name=invited_user.name,
            workspace_name=workspace.name,
            invitation_link=invitation_link
        )

        return jsonify({
            "message": "Workspace invitation sent successfully.",
            "invitation": invitation.to_dict()
        }), 201

    except Exception:
        current_app.logger.exception(
            "Failed to send workspace invitation email."
        )

        db.session.delete(invitation)
        db.session.commit()

        return jsonify({
            "error": (
                "Invitation email could not be sent. "
                "Please try again."
            )
        }), 503


# ---------------- ACCEPT INVITATION ----------------

@workspaces_bp.post("/invitations/accept")
@jwt_required()
def accept_invitation():
    user = _current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    data = request.get_json(silent=True) or {}
    token = (data.get("token") or "").strip()

    if not token:
        return jsonify({
            "error": "Invitation token is required."
        }), 400

    token_hash = hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()

    invitation = WorkspaceInvitation.query.filter_by(
        token_hash=token_hash,
        status="pending"
    ).with_for_update().first()

    if not invitation:
        return jsonify({
            "error": "Invalid or unavailable invitation."
        }), 404

    expires_at = invitation.expires_at

    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if datetime.now(timezone.utc) > expires_at:
        invitation.status = "expired"
        db.session.commit()

        return jsonify({
            "error": "This invitation has expired."
        }), 400

    if invitation.email.lower() != user.email.lower():
        return jsonify({
            "error": (
                "This invitation was sent to a different email address."
            )
        }), 403

    if _get_membership(invitation.workspace_id, user.id):
        invitation.status = "accepted"
        db.session.commit()

        return jsonify({
            "message": "You are already a member of this workspace."
        }), 200

    try:
        member = WorkspaceMember(
            workspace_id=invitation.workspace_id,
            user_id=user.id,
            role="member"
        )

        db.session.add(member)
        invitation.status = "accepted"
        db.session.commit()

        return jsonify({
            "message": "Workspace invitation accepted successfully.",
            "workspace_id": invitation.workspace_id
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Invitation acceptance failed.")

        return jsonify({
            "error": "Unable to accept workspace invitation."
        }), 500


# ---------------- LIST WORKSPACE MEMBERS ----------------

@workspaces_bp.get("/<int:workspace_id>/members")
@jwt_required()
def list_workspace_members(workspace_id):
    user = _current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    membership = _get_membership(workspace_id, user.id)

    if not membership:
        return jsonify({
            "error": "Workspace not found or access denied."
        }), 404

    members = WorkspaceMember.query.filter_by(
        workspace_id=workspace_id
    ).all()

    return jsonify({
        "total_members": len(members),
        "members": [
            member.to_dict()
            for member in members
        ]
    }), 200


# ---------------- LIST MY PROJECTS ----------------

@workspaces_bp.get("/my-projects")
@jwt_required()
def list_my_projects():
    user = _current_user()

    if not user:
        return jsonify({
            "error": "User not found."
        }), 404

    try:
        projects = (
            Project.query
            .filter_by(user_id=user.id)
            .order_by(Project.created_at.desc())
            .all()
        )

        return jsonify({
            "total_projects": len(projects),
            "projects": [
                project.to_dict()
                for project in projects
            ]
        }), 200

    except Exception:
        current_app.logger.exception(
            "Unable to retrieve user projects."
        )

        return jsonify({
            "error": "Unable to retrieve your projects."
        }), 500


# ---------------- SHARE PROJECT WITH WORKSPACE ----------------

@workspaces_bp.post("/<int:workspace_id>/projects")
@jwt_required()
def share_project(workspace_id):
    user = _current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    membership = _get_membership(workspace_id, user.id)

    if not membership:
        return jsonify({
            "error": "Workspace not found or access denied."
        }), 404

    data = request.get_json(silent=True) or {}
    project_id = data.get("project_id")

    if not project_id:
        return jsonify({
            "error": "Project ID is required."
        }), 400

    try:
        project_id = int(project_id)
    except (TypeError, ValueError):
        return jsonify({
            "error": "Invalid project ID."
        }), 400

    project = Project.query.filter_by(
        id=project_id,
        user_id=user.id
    ).first()

    if not project:
        return jsonify({
            "error": (
                "Project not found or you do not own this project."
            )
        }), 404

    existing_share = WorkspaceProject.query.filter_by(
        workspace_id=workspace_id,
        project_id=project_id
    ).first()

    if existing_share:
        return jsonify({
            "error": "This project is already shared with the workspace."
        }), 409

    try:
        workspace_project = WorkspaceProject(
            workspace_id=workspace_id,
            project_id=project_id,
            shared_by_id=user.id
        )

        db.session.add(workspace_project)
        db.session.commit()

        return jsonify({
            "message": "Project shared with workspace successfully.",
            "shared_project": workspace_project.to_dict()
        }), 201

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Project sharing failed.")

        return jsonify({
            "error": "Unable to share project with workspace."
        }), 500


# ---------------- LIST SHARED WORKSPACE PROJECTS ----------------

@workspaces_bp.get("/<int:workspace_id>/projects")
@jwt_required()
def list_workspace_projects(workspace_id):
    user = _current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    membership = _get_membership(workspace_id, user.id)

    if not membership:
        return jsonify({
            "error": "Workspace not found or access denied."
        }), 404

    shared_projects = WorkspaceProject.query.filter_by(
        workspace_id=workspace_id
    ).order_by(
        WorkspaceProject.shared_at.desc()
    ).all()

    projects = []

    for shared_project in shared_projects:
        project = shared_project.project

        if project:
            project_data = project.to_dict()

            project_data["shared_by_id"] = shared_project.shared_by_id

            project_data["shared_at"] = (
                shared_project.shared_at.isoformat()
                if shared_project.shared_at else None
            )

            project_data["can_remove"] = (
                shared_project.shared_by_id == user.id
                or membership.role in ("owner", "admin")
            )

            projects.append(project_data)

    return jsonify({
        "total_projects": len(projects),
        "projects": projects
    }), 200

# ---------------- CHANGE MEMBER ROLE ----------------

@workspaces_bp.put("/<int:workspace_id>/members/<int:member_id>/role")
@jwt_required()
def update_member_role(workspace_id, member_id):
    user = _current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    current_membership = _get_membership(workspace_id, user.id)

    if not current_membership or current_membership.role != "owner":
        return jsonify({
            "error": "Only the workspace owner can change member roles."
        }), 403

    target = WorkspaceMember.query.filter_by(
        id=member_id,
        workspace_id=workspace_id
    ).first()

    if not target:
        return jsonify({
            "error": "Workspace member not found."
        }), 404

    if target.role == "owner":
        return jsonify({
            "error": "The workspace owner's role cannot be changed."
        }), 400

    data = request.get_json(silent=True) or {}
    new_role = (data.get("role") or "").strip().lower()

    if new_role not in ("admin", "member"):
        return jsonify({
            "error": "Role must be either admin or member."
        }), 400

    target.role = new_role

    try:
        db.session.commit()

        return jsonify({
            "message": "Member role updated successfully.",
            "member": target.to_dict()
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Member role update failed.")

        return jsonify({
            "error": "Unable to update member role."
        }), 500


# ---------------- REMOVE WORKSPACE MEMBER ----------------

@workspaces_bp.delete("/<int:workspace_id>/members/<int:member_id>")
@jwt_required()
def remove_workspace_member(workspace_id, member_id):
    user = _current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    current_membership = _get_membership(workspace_id, user.id)

    if not _can_manage_workspace(current_membership):
        return jsonify({
            "error": "Only workspace owners and admins can remove members."
        }), 403

    target = WorkspaceMember.query.filter_by(
        id=member_id,
        workspace_id=workspace_id
    ).first()

    if not target:
        return jsonify({
            "error": "Workspace member not found."
        }), 404

    if target.role == "owner":
        return jsonify({
            "error": "The workspace owner cannot be removed."
        }), 400

    if (
        current_membership.role == "admin"
        and target.role == "admin"
    ):
        return jsonify({
            "error": "Admins cannot remove other admins."
        }), 403

    db.session.delete(target)

    try:
        db.session.commit()

        return jsonify({
            "message": "Workspace member removed successfully."
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Member removal failed.")

        return jsonify({
            "error": "Unable to remove workspace member."
        }), 500


# ---------------- DELETE WORKSPACE ----------------

@workspaces_bp.delete("/<int:workspace_id>")
@jwt_required()
def delete_workspace(workspace_id):
    user = _current_user()

    if not user:
        return jsonify({"error": "User not found."}), 404

    workspace = Workspace.query.filter_by(
        id=workspace_id,
        owner_id=user.id
    ).first()

    if not workspace:
        return jsonify({
            "error": "Workspace not found or you are not its owner."
        }), 404

    try:
        db.session.delete(workspace)
        db.session.commit()

        return jsonify({
            "message": "Workspace deleted successfully."
        }), 200

    except Exception:
        db.session.rollback()
        current_app.logger.exception("Workspace deletion failed.")

        return jsonify({
            "error": "Unable to delete workspace."
        }), 500
