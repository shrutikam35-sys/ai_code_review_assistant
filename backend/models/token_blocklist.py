from datetime import datetime, timezone
from extensions import db


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class TokenBlocklist(db.Model):
    """Stores revoked JWT token IDs (jti) to support server-side logout."""

    __tablename__ = "token_blocklist"

    id = db.Column(db.Integer, primary_key=True)
    jti = db.Column(db.String(64), nullable=False, unique=True, index=True)
    created_at = db.Column(db.DateTime(timezone=True), default=_utcnow, nullable=False)
