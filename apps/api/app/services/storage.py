from pathlib import Path

from app.core.config import get_settings


class StorageService:
    @staticmethod
    def ensure_storage_dir() -> Path:
        settings = get_settings()
        path = Path(settings.storage_dir).resolve()
        path.mkdir(parents=True, exist_ok=True)
        return path
