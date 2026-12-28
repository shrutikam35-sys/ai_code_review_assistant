
from datetime import datetime, timezone

from extensions import db


def _utcnow():
    return datetime.now(timezone.utc)


class Workspace(db.Model):
    __tablename__ = "workspaces"

    id = db.Column(db.Integer, primary_key=True)

    name = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text, nullable=True)

    owner_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=_utcnow,
        nullable=False
    )

    members = db.relationship(
        "WorkspaceMember",
        back_populates="workspace",
        cascade="all, delete-orphan",
        lazy="selectin"
    )

    invitations = db.relationship(
        "WorkspaceInvitation",
        back_populates="workspace",
        cascade="all, delete-orphan",
        lazy="selectin"
    )

    workspace_projects = db.relationship(
        "WorkspaceProject",
        back_populates="workspace",
        cascade="all, delete-orphan",
        lazy="selectin"
    )

    owner = db.relationship(
        "User",
        foreign_keys=[owner_id]
    )

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "owner_id": self.owner_id,
            "created_at": (
                self.created_at.isoformat()
                if self.created_at else None
            ),
            "member_count": len(self.members),
            "project_count": len(self.workspace_projects)
        }


class WorkspaceMember(db.Model):
    __tablename__ = "workspace_members"

    id = db.Column(db.Integer, primary_key=True)

    workspace_id = db.Column(
        db.Integer,
        db.ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    role = db.Column(
        db.String(20),
        nullable=False,
        default="member"
    )

    joined_at = db.Column(
        db.DateTime(timezone=True),
        default=_utcnow,
        nullable=False
    )

    __table_args__ = (
        db.UniqueConstraint(
            "workspace_id",
            "user_id",
            name="uq_workspace_member"
        ),
    )

    workspace = db.relationship(
        "Workspace",
        back_populates="members"
    )

    user = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "workspace_id": self.workspace_id,
            "user_id": self.user_id,
            "name": self.user.name if self.user else None,
            "email": self.user.email if self.user else None,
            "role": self.role,
            "joined_at": (
                self.joined_at.isoformat()
                if self.joined_at else None
            )
        }


class WorkspaceInvitation(db.Model):
    __tablename__ = "workspace_invitations"

    id = db.Column(db.Integer, primary_key=True)

    workspace_id = db.Column(
        db.Integer,
        db.ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    email = db.Column(
        db.String(255),
        nullable=False,
        index=True
    )

    invited_by_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    token_hash = db.Column(
        db.String(64),
        unique=True,
        nullable=False
    )

    status = db.Column(
        db.String(20),
        nullable=False,
        default="pending"
    )

    expires_at = db.Column(
        db.DateTime(timezone=True),
        nullable=False
    )

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=_utcnow,
        nullable=False
    )

    workspace = db.relationship(
        "Workspace",
        back_populates="invitations"
    )

    invited_by = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "workspace_id": self.workspace_id,
            "email": self.email,
            "status": self.status,
            "expires_at": (
                self.expires_at.isoformat()
                if self.expires_at else None
            ),
            "created_at": (
                self.created_at.isoformat()
                if self.created_at else None
            )
        }


class WorkspaceProject(db.Model):
    __tablename__ = "workspace_projects"

    id = db.Column(db.Integer, primary_key=True)

    workspace_id = db.Column(
        db.Integer,
        db.ForeignKey("workspaces.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    project_id = db.Column(
        db.Integer,
        db.ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    shared_by_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    shared_at = db.Column(
        db.DateTime(timezone=True),
        default=_utcnow,
        nullable=False
    )

    __table_args__ = (
        db.UniqueConstraint(
            "workspace_id",
            "project_id",
            name="uq_workspace_project"
        ),
    )

    workspace = db.relationship(
        "Workspace",
        back_populates="workspace_projects"
    )

    project = db.relationship("Project")

    shared_by = db.relationship("User")

    def to_dict(self):
        return {
            "id": self.id,
            "workspace_id": self.workspace_id,
            "project_id": self.project_id,
            "project_name": (
                self.project.project_name if self.project else None
            ),
            "shared_by_id": self.shared_by_id,
            "shared_at": (
                self.shared_at.isoformat()
                if self.shared_at else None
            )
        }
