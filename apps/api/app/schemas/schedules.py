from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class ScheduleCreateRequest(BaseModel):
    goal_id: str
    cron_expression: str = Field(min_length=5, max_length=120)
    timezone: str = Field(default="UTC", min_length=2, max_length=64)


class ScheduleUpdateRequest(BaseModel):
    cron_expression: Optional[str] = None
    timezone: Optional[str] = None
    status: Optional[Literal["enabled", "disabled"]] = None


class ScheduleResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    goal_id: str
    cron_expression: str
    timezone: str
    status: str
    last_run_at: Optional[datetime]
    next_run_at: Optional[datetime]
    created_at: datetime
    updated_at: datetime
