
import json
import subprocess
import sys
from pathlib import Path


def normalize_blocks(data):
    """Convert Radon JSON output into a list of dictionaries."""

    if isinstance(data, list):
        return [item for item in data if isinstance(item, dict)]

    if isinstance(data, dict):

        # A single block or module-level result
        if any(key in data for key in ("name", "mi", "complexity", "rank")):
            return [data]

        # Some output formats contain blocks inside this key
        if isinstance(data.get("blocks"), list):
            return [
                item for item in data["blocks"]
                if isinstance(item, dict)
            ]

        # Handle nested dictionary/list results
        results = []

        for value in data.values():
            if isinstance(value, dict):
                results.append(value)
            elif isinstance(value, list):
                results.extend(
                    item for item in value
                    if isinstance(item, dict)
                )

        return results

    return []


def get_file_results(data, path):
    """Get results for the analyzed file."""

    if not isinstance(data, dict):
        return []

    file_key = str(path.resolve())

    results = data.get(file_key)

    if results is None:
        results = data.get(path.name)

    if results is None:
        for key, value in data.items():
            if Path(key).name == path.name:
                results = value
                break

    return normalize_blocks(results)


def analyze_complexity(file_path):
    """
    Analyze Python code complexity using Radon.
    Returns cyclomatic complexity and maintainability index.
    """

    path = Path(file_path)

    if not path.is_file():
        raise FileNotFoundError("Python file not found.")

    if path.suffix.lower() != ".py":
        raise ValueError("Radon can analyze Python files only.")

    cc_command = [
        sys.executable, "-m", "radon", "cc",
        "-j", "-s", str(path.resolve())
    ]

    mi_command = [
        sys.executable, "-m", "radon", "mi",
        "-j", "-s", str(path.resolve())
    ]

    try:
        cc_result = subprocess.run(
            cc_command,
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )

        mi_result = subprocess.run(
            mi_command,
            capture_output=True,
            text=True,
            timeout=30,
            check=False,
        )

        if cc_result.returncode != 0:
            raise RuntimeError(
                f"Radon complexity error: {cc_result.stderr}"
            )

        if mi_result.returncode != 0:
            raise RuntimeError(
                f"Radon maintainability error: {mi_result.stderr}"
            )

        complexity_data = json.loads(cc_result.stdout or "{}")
        maintainability_data = json.loads(mi_result.stdout or "{}")

    except subprocess.TimeoutExpired as error:
        raise RuntimeError("Radon analysis timed out.") from error

    except json.JSONDecodeError as error:
        raise RuntimeError(
            "Could not read Radon analysis results."
        ) from error

    complexity_blocks = get_file_results(complexity_data, path)
    maintainability_blocks = get_file_results(
        maintainability_data, path
    )

    complexity = []

    for block in complexity_blocks:
        complexity.append({
            "name": block.get("name", ""),
            "type": block.get("type", ""),
            "complexity": block.get("complexity", 0),
            "line": block.get("lineno", 0),
            "rank": block.get("rank", ""),
        })

    maintainability = []

    for block in maintainability_blocks:
        maintainability.append({
            "type": block.get("type", ""),
            "name": block.get("name", ""),
            "mi": block.get("mi", 0),
            "rank": block.get("rank", ""),
            "line": block.get("lineno", 0),
        })

    return {
        "tool": "Radon",
        "complexity": complexity,
        "maintainability": maintainability,
        "total_blocks": len(complexity),
    }
