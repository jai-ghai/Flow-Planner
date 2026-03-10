from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]
ENV_FILE = BASE_DIR / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=str(ENV_FILE), env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Action Flow AI API"
    app_env: str = "development"
    database_url: str = "sqlite:///./actionflow.db"
    redis_url: str = "redis://localhost:6379/0"
    execution_mode: str = "queue"
    cors_origins: str = Field(default="http://localhost:3000")
    request_timeout_seconds: float = 30.0

    gemini_api_key: str = ""
    gemini_planner_model: str = "gemini-2.0-flash"
    gemini_execution_model: str = "gemini-2.0-flash"

    storage_dir: str = "./storage"

    google_client_id: str = ""
    google_client_secret: str = ""
    google_redirect_uri: str = "http://localhost:8000/api/integrations/google-drive/callback"

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
