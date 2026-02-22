"""Clone repos and walk file trees."""

import shutil
from pathlib import Path
from git import Repo
from app.config import settings
from app.models.schemas import FileInfo

# Directories and files to always skip
SKIP_DIRS = {
    ".git", "node_modules", "__pycache__", ".venv", "venv", "env",
    ".next", ".nuxt", "dist", "build", ".tox", ".mypy_cache",
    ".pytest_cache", "coverage", ".idea", ".vscode", "vendor",
    "target", "bin", "obj", ".gradle", ".terraform",
}

SKIP_EXTENSIONS = {
    ".lock", ".svg", ".png", ".jpg", ".jpeg", ".gif", ".ico",
    ".woff", ".woff2", ".ttf", ".eot", ".mp3", ".mp4", ".zip",
    ".tar", ".gz", ".pdf", ".pyc", ".so", ".dll", ".exe",
    ".min.js", ".min.css", ".map", ".DS_Store",
}

LANGUAGE_MAP = {
    ".py": "python",
    ".js": "javascript",
    ".jsx": "javascript",
    ".ts": "typescript",
    ".tsx": "typescript",
    ".java": "java",
    ".go": "go",
    ".rs": "rust",
    ".rb": "ruby",
    ".php": "php",
    ".c": "c",
    ".cpp": "cpp",
    ".h": "c",
    ".hpp": "cpp",
    ".cs": "csharp",
    ".swift": "swift",
    ".kt": "kotlin",
    ".scala": "scala",
    ".r": "r",
    ".sql": "sql",
    ".sh": "shell",
    ".bash": "shell",
    ".yml": "yaml",
    ".yaml": "yaml",
    ".json": "json",
    ".toml": "toml",
    ".md": "markdown",
    ".html": "html",
    ".css": "css",
    ".scss": "scss",
    ".dockerfile": "dockerfile",
}


def clone_repo(repo_url: str, branch: str = "main", clone_dir: Path | None = None) -> Path:
    """Clone a GitHub repo and return the local path."""
    # Extract repo name from URL
    repo_name = repo_url.rstrip("/").split("/")[-1].replace(".git", "")

    if clone_dir:
        clone_path = clone_dir / repo_name
    else:
        settings.repos_dir.mkdir(parents=True, exist_ok=True)
        clone_path = settings.repos_dir / repo_name

    # Clean up if already exists
    if clone_path.exists():
        shutil.rmtree(clone_path)

    try:
        Repo.clone_from(repo_url, clone_path, branch=branch, depth=1)
    except Exception:
        # Try without specifying branch (some repos use 'master')
        Repo.clone_from(repo_url, clone_path, depth=1)

    return clone_path


def walk_files(repo_path: Path) -> list[FileInfo]:
    """Walk the repo and collect file information."""
    files: list[FileInfo] = []

    for file_path in sorted(repo_path.rglob("*")):
        if not file_path.is_file():
            continue

        # Skip hidden and ignored directories
        parts = file_path.relative_to(repo_path).parts
        if any(part in SKIP_DIRS or part.startswith(".") for part in parts):
            continue

        # Skip by extension
        suffix = file_path.suffix.lower()
        if suffix in SKIP_EXTENSIONS:
            continue

        # Skip large files
        size = file_path.stat().st_size
        if size > settings.max_file_size_kb * 1024:
            continue

        # Determine language
        name_lower = file_path.name.lower()
        if name_lower == "dockerfile":
            language = "dockerfile"
        elif name_lower in ("makefile", "gnumakefile"):
            language = "makefile"
        else:
            language = LANGUAGE_MAP.get(suffix, "unknown")

        # Skip unknown binary-ish files
        if language == "unknown" and suffix not in {".txt", ".env", ".cfg", ".ini", ".conf"}:
            continue

        rel_path = str(file_path.relative_to(repo_path))
        files.append(FileInfo(
            path=rel_path,
            language=language,
            size_bytes=size,
        ))

        if len(files) >= settings.max_files:
            break

    return files