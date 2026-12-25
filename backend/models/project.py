from datetime import datetime, timezone
from extensions import db


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Project(db.Model):
    __tablename__ = "projects"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    project_name = db.Column(db.String(200), nullable=False)
    # "file" | "snippet" | "github"
    upload_type = db.Column(db.String(32), nullable=False)
    source_url = db.Column(db.String(500), nullable=True)
    language = db.Column(db.String(50), nullable=True, default="python")
    created_at = db.Column(db.DateTime(timezone=True), default=_utcnow, nullable=False)

    user = db.relationship("User", back_populates="projects")
    reviews = db.relationship(
        "Review",
        back_populates="project",
        cascade="all, delete-orphan",
        lazy="dynamic",
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "project_name": self.project_name,
            "upload_type": self.upload_type,
            "source_url": self.source_url,
            "language": self.language,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
