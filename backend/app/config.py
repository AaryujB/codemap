from pydantic_settings import BaseSettings
from pathlib import Path


class Settings(BaseSettings):
    anthropic_api_key: str = ""
    repos_dir: Path = Path("./repos")
    max_file_size_kb: int = 500  # skip files larger than this
    max_files: int = 300  # max files to analyze
    claude_model: str = "claude-sonnet-4-20250514"

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


settings = Settings()
