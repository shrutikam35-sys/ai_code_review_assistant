from extensions import db


class ReviewFinding(db.Model):
    __tablename__ = "review_findings"

    id = db.Column(db.Integer, primary_key=True)
    review_id = db.Column(
        db.Integer,
        db.ForeignKey("reviews.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    # "pylint" | "bandit" | "radon" | "ai"
    source = db.Column(db.String(32), nullable=False, default="ai")
    # "bug" | "security" | "style" | "performance" | "smell" | "naming" | "refactor" | "complexity" | "best_practice"
    category = db.Column(db.String(50), nullable=False, default="best_practice")
    # "critical" | "high" | "medium" | "low" | "info"
    severity = db.Column(db.String(20), nullable=False, default="info", index=True)
    issue = db.Column(db.String(300), nullable=False)
    explanation = db.Column(db.Text, nullable=True)
    suggestion = db.Column(db.Text, nullable=True)
    file_name = db.Column(db.String(255), nullable=True)
    line_number = db.Column(db.Integer, nullable=True)

    review = db.relationship("Review", back_populates="findings")

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "review_id": self.review_id,
            "source": self.source,
            "category": self.category,
            "severity": self.severity,
            "issue": self.issue,
            "explanation": self.explanation,
            "suggestion": self.suggestion,
            "file_name": self.file_name,
            "line_number": self.line_number,
        }
