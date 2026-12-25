
import json
import re
import subprocess
import sys
from pathlib import Path


def analyze_python_code(file_path):
    """Analyze Python code using Pylint."""

    path = Path(file_path)

    if not path.is_file():
        raise FileNotFoundError("Python file not found.")

    if path.suffix.lower() != ".py":
        raise ValueError("Pylint can analyze Python files only.")

    base_command = [
        sys.executable,
        "-m",
        "pylint",
    ]

    try:
        # First run: Get issues in JSON format
        json_result = subprocess.run(
            base_command + [
                "--output-format=json",
                str(path.resolve()),
            ],
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )

        issues = json.loads(json_result.stdout or "[]")

        # Second run: Get the Pylint score in text format
        score_result = subprocess.run(
            base_command + [
                "--score=yes",
                str(path.resolve()),
            ],
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )

    except subprocess.TimeoutExpired as error:
        raise RuntimeError("Pylint analysis timed out.") from error

    except json.JSONDecodeError as error:
        raise RuntimeError(
            "Could not read Pylint analysis results."
        ) from error

    formatted_issues = []

    for issue in issues:
        formatted_issues.append({
            "type": issue.get("type", "unknown"),
            "message": issue.get("message", ""),
            "symbol": issue.get("symbol", ""),
            "line": issue.get("line", 0),
            "column": issue.get("column", 0),
            "path": issue.get("path", ""),
        })

    output = score_result.stdout + "\n" + score_result.stderr

    score_match = re.search(
        r"rated at\s+(-?\d+(?:\.\d+)?)/10",
        output,
        re.IGNORECASE
    )

    score = (
        float(score_match.group(1))
        if score_match
        else None
    )

    return {
        "tool": "Pylint",
        "score": score,
        "total_issues": len(formatted_issues),
        "issues": formatted_issues,
    }
