
import tempfile
from pathlib import Path
from urllib.parse import urlparse

from git import Repo, GitCommandError


ALLOWED_EXTENSIONS = {
    ".py", ".js", ".jsx", ".ts", ".tsx",
    ".java", ".c", ".cpp", ".html", ".css", ".sql"
}

MAX_FILES = 100
MAX_FILE_SIZE = 200_000  # 200 KB per file


def validate_github_url(repo_url):
    """Validate a public GitHub repository URL."""

    parsed = urlparse(repo_url.strip())

    if (
        parsed.scheme != "https"
        or parsed.netloc.lower() != "github.com"
    ):
        raise ValueError("Please provide a valid HTTPS GitHub URL.")

    parts = [part for part in parsed.path.strip("/").split("/") if part]

    if len(parts) != 2:
        raise ValueError("URL must look like https://github.com/owner/repository")

    owner, repository = parts

    if not owner or not repository:
        raise ValueError("GitHub owner or repository name is missing.")

    return f"https://github.com/{owner}/{repository.removesuffix('.git')}.git"


def clone_github_repository(repo_url):
    """Clone a public GitHub repository into a temporary directory."""

    clean_url = validate_github_url(repo_url)

    temp_dir = tempfile.mkdtemp(prefix="code_review_")

    try:
        Repo.clone_from(
            clean_url,
            temp_dir,
            depth=1,
            no_checkout=False
        )
    except GitCommandError as error:
        raise ValueError(
            "Could not clone the repository. Check that it is public and the URL is correct."
        ) from error

    return temp_dir


def get_repository_code(repo_path):
    """Collect supported source files from a cloned repository."""

    root = Path(repo_path)
    code_files = {}

    ignored_directories = {
        ".git", "node_modules", "venv", ".venv",
        "__pycache__", "dist", "build"
    }

    for path in root.rglob("*"):
        if not path.is_file():
            continue

        if any(part in ignored_directories for part in path.parts):
            continue

        if path.suffix.lower() not in ALLOWED_EXTENSIONS:
            continue

        if len(code_files) >= MAX_FILES:
            break

        try:
            if path.stat().st_size > MAX_FILE_SIZE:
                continue

            code = path.read_text(encoding="utf-8")

            relative_path = str(path.relative_to(root))
            code_files[relative_path] = code

        except (UnicodeDecodeError, OSError):
            continue

    return code_files
