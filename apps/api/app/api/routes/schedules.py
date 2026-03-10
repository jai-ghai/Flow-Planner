from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.models import Goal, Schedule, ScheduleStatus
from app.schemas.schedules import ScheduleCreateRequest, ScheduleResponse, ScheduleUpdateRequest
from app.services.scheduler import ScheduleService

router = APIRouter(prefix="/schedules", tags=["schedules"])


@router.get("", response_model=list[ScheduleResponse])
def list_schedules(db: Session = Depends(get_db)) -> list[ScheduleResponse]:
    rows = db.query(Schedule).order_by(Schedule.created_at.desc()).all()
    return [ScheduleResponse.model_validate(row) for row in rows]


@router.post("", response_model=ScheduleResponse, status_code=status.HTTP_201_CREATED)
def create_schedule(payload: ScheduleCreateRequest, db: Session = Depends(get_db)) -> ScheduleResponse:
    goal = db.get(Goal, payload.goal_id)
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    if not ScheduleService.validate_cron(payload.cron_expression):
        raise HTTPException(status_code=400, detail="Invalid cron expression")

    row = Schedule(
        goal_id=payload.goal_id,
        cron_expression=payload.cron_expression,
        timezone=payload.timezone,
        status=ScheduleStatus.ENABLED,
        next_run_at=ScheduleService.next_run(payload.cron_expression, payload.timezone),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return ScheduleResponse.model_validate(row)


@router.patch("/{schedule_id}", response_model=ScheduleResponse)
def update_schedule(
    schedule_id: str,
    payload: ScheduleUpdateRequest,
    db: Session = Depends(get_db),
) -> ScheduleResponse:
    row = db.get(Schedule, schedule_id)
    if not row:
        raise HTTPException(status_code=404, detail="Schedule not found")

    data = payload.model_dump(exclude_unset=True)
    if "cron_expression" in data and not ScheduleService.validate_cron(data["cron_expression"]):
        raise HTTPException(status_code=400, detail="Invalid cron expression")

    for key, value in data.items():
        setattr(row, key, value)

    if row.status in {ScheduleStatus.ENABLED, "enabled"}:
        row.next_run_at = ScheduleService.next_run(row.cron_expression, row.timezone)

    db.commit()
    db.refresh(row)
    return ScheduleResponse.model_validate(row)


@router.delete("/{schedule_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_schedule(schedule_id: str, db: Session = Depends(get_db)) -> None:
    row = db.get(Schedule, schedule_id)
    if not row:
        raise HTTPException(status_code=404, detail="Schedule not found")
    db.delete(row)
    db.commit()
