
from pathlib import Path
from uuid import uuid4

from werkzeug.utils import secure_filename


# Supported programming file extensions
ALLOWED_EXTENSIONS = {
    ".py",
    ".js",
    ".jsx",
    ".ts",
    ".tsx",
    ".java",
    ".c",
    ".cpp",
    ".html",
    ".css",
    ".sql",
}


def validate_file(filename):
    """Check whether the uploaded file has a supported extension."""

    if not filename:
        raise ValueError("No filename provided.")

    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file type: {extension}. "
            "Please upload a supported code file."
        )

    return True


def save_uploaded_file(file, upload_folder):
    """Validate and save an uploaded code file."""

    if file is None or not file.filename:
        raise ValueError("Please select a file.")

    validate_file(file.filename)

    original_name = secure_filename(file.filename)

    if not original_name:
        raise ValueError("Invalid filename.")

    folder = Path(upload_folder)
    folder.mkdir(parents=True, exist_ok=True)

    unique_name = f"{uuid4().hex}_{original_name}"
    file_path = folder / unique_name

    file.save(str(file_path))

    return {
        "original_filename": original_name,
        "saved_filename": unique_name,
        "file_path": str(file_path),
        "extension": file_path.suffix.lower(),
    }


def read_code_file(file_path):
    """Read the contents of a saved code file."""

    path = Path(file_path)

    if not path.is_file():
        raise FileNotFoundError("The uploaded file could not be found.")

    if path.suffix.lower() not in ALLOWED_EXTENSIONS:
        raise ValueError("Unsupported code file.")

    try:
        return path.read_text(encoding="utf-8")
    except UnicodeDecodeError as error:
        raise ValueError(
            "The file must contain valid UTF-8 text."
        ) from error
