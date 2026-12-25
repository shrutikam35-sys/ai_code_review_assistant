import re
from pathlib import Path
from typing import Iterable, Optional

EMAIL_REGEX = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
GITHUB_REPO_REGEX = re.compile(
    r"^https?://(?:www\.)?github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+?)(?:\.git)?/?$"
)


def is_valid_email(email: str) -> bool:
    return bool(email and EMAIL_REGEX.match(email.strip()))


def validate_password(password: str) -> Optional[str]:
    """Return an error message if the password is too weak, otherwise None."""
    if not password or len(password) < 8:
        return "Password must be at least 8 characters long."
    if not re.search(r"[A-Za-z]", password):
        return "Password must contain at least one letter."
    if not re.search(r"\d", password):
        return "Password must contain at least one number."
    return None


def is_allowed_file(filename: str, allowed_extensions: Iterable[str]) -> bool:
    if not filename or "." not in filename:
        return False
    ext = Path(filename).suffix.lstrip(".").lower()
    return ext in {e.lower() for e in allowed_extensions}


def is_ignored_path(rel_path: str, ignored_dirs: Iterable[str]) -> bool:
    ignored = set(ignored_dirs)
    parts = Path(rel_path).parts
    return any(part in ignored for part in parts)


def parse_github_repo_url(url: str) -> Optional[tuple[str, str]]:
    """Extract (owner, repo) from a public GitHub repository URL."""
    if not url:
        return None
    match = GITHUB_REPO_REGEX.match(url.strip())
    if not match:
        return None
    return match.group(1), match.group(2)
