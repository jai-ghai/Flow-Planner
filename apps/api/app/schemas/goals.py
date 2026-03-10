from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class PlannerStep(BaseModel):
    step_index: int = Field(ge=0)
    description: str = Field(min_length=3)
    tool_hint: Optional[str] = None
    expected_output: Optional[str] = None


class PlannerResult(BaseModel):
    plan: list[PlannerStep]
    required_tools: list[str]
    recommended_model: str
    risk_level: Literal["low", "medium", "high"]


class GoalCreateRequest(BaseModel):
    prompt: str = Field(min_length=8, max_length=2000)


class GoalPlanUpdateRequest(BaseModel):
    plan: list[PlannerStep]
    required_tools: list[str] = Field(default_factory=list)
    recommended_model: str | None = None
    risk_level: Literal["low", "medium", "high"] | None = None


class GoalResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    prompt: str
    status: str
    planner: PlannerResult
    created_at: datetime
    updated_at: datetime
