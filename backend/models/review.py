from datetime import datetime, timezone

from extensions import db


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class Review(db.Model):
    __tablename__ = "reviews"

    id = db.Column(db.Integer, primary_key=True)

    project_id = db.Column(
        db.Integer,
        db.ForeignKey("projects.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    status = db.Column(
        db.String(32),
        nullable=False,
        default="completed"
    )

    review_score = db.Column(db.Float, nullable=True)
    summary = db.Column(db.Text, nullable=True)

    # Static analysis and complexity metrics
    pylint_score = db.Column(db.Float, nullable=True)
    maintainability_index = db.Column(db.Float, nullable=True)
    cyclomatic_complexity = db.Column(db.Float, nullable=True)

    total_loc = db.Column(db.Integer, nullable=True, default=0)
    num_classes = db.Column(db.Integer, nullable=True, default=0)
    num_functions = db.Column(db.Integer, nullable=True, default=0)
    avg_function_length = db.Column(db.Float, nullable=True, default=0.0)

    # Detailed analysis and documentation
    static_report_json = db.Column(db.JSON, nullable=True)
    documentation_json = db.Column(db.JSON, nullable=True)

    created_at = db.Column(
        db.DateTime(timezone=True),
        default=_utcnow,
        nullable=False
    )

    project = db.relationship(
        "Project",
        back_populates="reviews"
    )

    findings = db.relationship(
        "ReviewFinding",
        back_populates="review",
        cascade="all, delete-orphan",
        lazy="selectin"
    )

    def to_summary_dict(self) -> dict:
        severity_counts = {
            "critical": 0,
            "high": 0,
            "medium": 0,
            "low": 0,
            "info": 0
        }

        for finding in self.findings:
            severity = (finding.severity or "info").lower()

            if severity in severity_counts:
                severity_counts[severity] += 1

        return {
            "id": self.id,
            "project_id": self.project_id,
            "project": self.project.to_dict() if self.project else None,
            "status": self.status,
            "review_score": self.review_score,
            "pylint_score": self.pylint_score,
            "maintainability_index": self.maintainability_index,
            "cyclomatic_complexity": self.cyclomatic_complexity,
            "total_loc": self.total_loc,
            "num_classes": self.num_classes,
            "num_functions": self.num_functions,
            "avg_function_length": self.avg_function_length,
            "summary": self.summary,
            "findings_count": len(self.findings),
            "severity_counts": severity_counts,
            "created_at": (
                self.created_at.isoformat()
                if self.created_at else None
            )
        }

    def to_detail_dict(self) -> dict:
        data = self.to_summary_dict()

        data["static_report"] = self.static_report_json
        data["documentation"] = self.documentation_json
        data["findings"] = [
            finding.to_dict()
            for finding in self.findings
        ]

        return data