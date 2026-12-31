
from datetime import datetime, timezone

from extensions import bcrypt, db


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)

    name = db.Column(
        db.String(120),
        nullable=False
    )

    email = db.Column(
        db.String(255),
        unique=True,
        nullable=False,
        index=True
    )

    password_hash = db.Column(
        db.String(255),
        nullable=False
    )

    # User theme preference
    theme = db.Column(
        db.String(10),
        nullable=False,
        default="dark",
        server_default="dark"
    )

    # GitHub OAuth
    github_id = db.Column(
        db.String(50),
        unique=True,
        nullable=True,
        index=True
    )

    # Password reset
    reset_token = db.Column(
        db.String(255),
        nullable=True,
        index=True
    )

    reset_token_expires_at = db.Column(
        db.DateTime(timezone=True),
        nullable=True
    )

    # Timestamps
    created_at = db.Column(
        db.DateTime(timezone=True),
        default=_utcnow,
        nullable=False
    )

    updated_at = db.Column(
        db.DateTime(timezone=True),
        default=_utcnow,
        onupdate=_utcnow,
        nullable=False
    )

    projects = db.relationship(
        "Project",
        back_populates="user",
        cascade="all, delete-orphan",
        lazy="dynamic"
    )

    def set_password(self, raw_password: str) -> None:
        self.password_hash = bcrypt.generate_password_hash(
            raw_password
        ).decode("utf-8")

    def check_password(self, raw_password: str) -> bool:
        return bcrypt.check_password_hash(
            self.password_hash,
            raw_password
        )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "theme": self.theme or "dark",
            "created_at": (
                self.created_at.isoformat()
                if self.created_at else None
            ),
            "updated_at": (
                self.updated_at.isoformat()
                if self.updated_at else None
            ),
        }
