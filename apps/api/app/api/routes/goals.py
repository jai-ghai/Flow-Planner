from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import get_db
from app.models.models import Goal, GoalStatus
from app.schemas.goals import GoalCreateRequest, GoalPlanUpdateRequest, GoalResponse
from app.services.planner import PlannerService, PlannerServiceError

router = APIRouter(prefix="/goals", tags=["goals"])


def to_goal_response(goal: Goal) -> GoalResponse:
    planner_payload = {
        "plan": goal.plan,
        "required_tools": goal.required_tools,
        "recommended_model": goal.recommended_model or "gemini-2.5-pro",
        "risk_level": goal.risk_level,
    }
    return GoalResponse(
        id=goal.id,
        prompt=goal.prompt,
        status=goal.status.value if hasattr(goal.status, "value") else str(goal.status),
        planner=planner_payload,
        created_at=goal.created_at,
        updated_at=goal.updated_at,
    )


@router.post("", response_model=GoalResponse, status_code=status.HTTP_201_CREATED)
def create_goal(payload: GoalCreateRequest, db: Session = Depends(get_db)) -> GoalResponse:
    goal = Goal(
        prompt=payload.prompt,
        status=GoalStatus.DRAFT,
        plan=[],
        required_tools=[],
        recommended_model="gemini-2.5-pro",
        risk_level="medium",
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)

    settings = get_settings()
    try:
        planner = PlannerService.generate(payload.prompt)
    except PlannerServiceError as error:
        if not settings.planner_fallback_on_error:
            raise HTTPException(status_code=503, detail=str(error)) from error
        planner = PlannerService.generate_fallback(payload.prompt)

    goal.status = GoalStatus.PLANNED
    goal.plan = [step.model_dump() for step in planner.plan]
    goal.required_tools = planner.required_tools
    goal.recommended_model = planner.recommended_model
    goal.risk_level = planner.risk_level
    db.commit()
    db.refresh(goal)
    return to_goal_response(goal)


@router.get("", response_model=list[GoalResponse])
def list_goals(db: Session = Depends(get_db)) -> list[GoalResponse]:
    rows = db.query(Goal).order_by(Goal.created_at.desc()).all()
    return [to_goal_response(row) for row in rows]


@router.get("/{goal_id}", response_model=GoalResponse)
def get_goal(goal_id: str, db: Session = Depends(get_db)) -> GoalResponse:
    goal = db.get(Goal, goal_id)
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    return to_goal_response(goal)


@router.post("/{goal_id}/plan", response_model=GoalResponse)
def regenerate_plan(goal_id: str, db: Session = Depends(get_db)) -> GoalResponse:
    goal = db.get(Goal, goal_id)
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

    settings = get_settings()
    try:
        planner = PlannerService.generate(goal.prompt)
    except PlannerServiceError as error:
        if not settings.planner_fallback_on_error:
            raise HTTPException(status_code=503, detail=str(error)) from error
        planner = PlannerService.generate_fallback(goal.prompt)
    goal.plan = [step.model_dump() for step in planner.plan]
    goal.required_tools = planner.required_tools
    goal.recommended_model = planner.recommended_model
    goal.risk_level = planner.risk_level
    goal.status = GoalStatus.PLANNED

    db.commit()
    db.refresh(goal)
    return to_goal_response(goal)


@router.put("/{goal_id}/plan", response_model=GoalResponse)
def update_goal_plan(
    goal_id: str,
    payload: GoalPlanUpdateRequest,
    db: Session = Depends(get_db),
) -> GoalResponse:
    goal = db.get(Goal, goal_id)
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

    normalized_plan = sorted(payload.plan, key=lambda step: step.step_index)
    for idx, step in enumerate(normalized_plan):
        step.step_index = idx

    goal.plan = [step.model_dump() for step in normalized_plan]
    goal.required_tools = payload.required_tools
    if payload.recommended_model:
        goal.recommended_model = payload.recommended_model
    if payload.risk_level:
        goal.risk_level = payload.risk_level
    goal.status = GoalStatus.PLANNED

    db.commit()
    db.refresh(goal)
    return to_goal_response(goal)
