
import json
import subprocess
import sys
from pathlib import Path


def analyze_security(file_path):
    """
    Analyze a Python file using Bandit.
    Returns potential security issues.
    """

    path = Path(file_path)

    if not path.is_file():
        raise FileNotFoundError("Python file not found.")

    if path.suffix.lower() != ".py":
        raise ValueError("Bandit can analyze Python files only.")

    command = [
        sys.executable,
        "-m",
        "bandit",
        "-f",
        "json",
        str(path.resolve()),
    ]

    try:
        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )

        report = json.loads(result.stdout or "{}")

    except subprocess.TimeoutExpired as error:
        raise RuntimeError("Bandit security analysis timed out.") from error

    except json.JSONDecodeError as error:
        raise RuntimeError(
            "Could not read Bandit analysis results."
        ) from error

    issues = []

    for issue in report.get("results", []):
        issues.append({
            "severity": issue.get("issue_severity", "UNKNOWN"),
            "confidence": issue.get("issue_confidence", "UNKNOWN"),
            "message": issue.get("issue_text", ""),
            "test_id": issue.get("test_id", ""),
            "line": issue.get("line_number", 0),
            "filename": issue.get("filename", ""),
        })

    metrics = report.get("metrics", {}).get("_totals", {})

    return {
        "tool": "Bandit",
        "total_issues": len(issues),
        "high_severity": sum(
            1 for issue in issues
            if issue["severity"] == "HIGH"
        ),
        "medium_severity": sum(
            1 for issue in issues
            if issue["severity"] == "MEDIUM"
        ),
        "low_severity": sum(
            1 for issue in issues
            if issue["severity"] == "LOW"
        ),
        "metrics": metrics,
        "issues": issues,
    }
