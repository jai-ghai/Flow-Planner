from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class ModelCreateRequest(BaseModel):
    provider: Literal["gemini", "openai", "claude", "groq"]
    model_name: str = Field(min_length=2, max_length=120)
    api_key: str = Field(min_length=8, max_length=512)
    is_default: bool = False


class ModelUpdateRequest(BaseModel):
    model_name: Optional[str] = None
    api_key: Optional[str] = None
    is_default: Optional[bool] = None
    status: Optional[Literal["active", "inactive", "invalid"]] = None


class ModelResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    provider: str
    model_name: str
    is_default: bool
    status: str
    created_at: datetime
    updated_at: datetime


class ModelTestRequest(BaseModel):
    provider: Literal["gemini", "openai", "claude", "groq"]
    model_name: str = Field(min_length=2, max_length=120)
    api_key: str = Field(min_length=8, max_length=512)


class ModelTestResponse(BaseModel):
    provider: str
    model_name: str
    status: Literal["ok", "failed"]
    detail: str
