from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field


class RunCreateRequest(BaseModel):
    goal_id: str
    model_override: Optional[str] = None


class RetryRunRequest(BaseModel):
    from_step_index: Optional[int] = Field(default=None, ge=0)


class ExecutionStepResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    run_id: str
    step_index: int
    description: str
    tool_used: Optional[str]
    status: str
    logs: str
    created_at: datetime
    updated_at: datetime


class ExecutionRunResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    goal_id: str
    status: str
    model_used: str
    current_step_index: int
    started_at: Optional[datetime]
    ended_at: Optional[datetime]
    created_at: datetime
    steps: list[ExecutionStepResponse]
