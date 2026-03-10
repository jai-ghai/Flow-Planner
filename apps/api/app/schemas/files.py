from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict


class FileAssetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    filename: str
    content_type: str
    size_bytes: int
    storage_path: str
    provider: str
    external_id: str | None
    status: str
    created_at: datetime
    updated_at: datetime


class FileUploadToDriveRequest(BaseModel):
    folder_id: str | None = None


class FileUploadToDriveResponse(BaseModel):
    file_id: str
    provider: Literal["google_drive"]
    external_id: str
    status: str
