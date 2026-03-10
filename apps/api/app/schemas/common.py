from datetime import datetime
from typing import Generic, List, TypeVar

from pydantic import BaseModel, ConfigDict


class APIModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class HealthResponse(APIModel):
    status: str
    environment: str
    timestamp: datetime


T = TypeVar("T")


class ListResponse(APIModel, Generic[T]):
    items: List[T]
    total: int
