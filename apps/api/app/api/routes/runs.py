from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.db.session import SessionLocal, get_db
from app.models.models import Goal
from app.schemas.runs import ExecutionRunResponse, RetryRunRequest, RunCreateRequest
from app.services.execution import ExecutionService, to_run_response
from app.workers.tasks import execute_run_task

router = APIRouter(prefix="/runs", tags=["runs"])


def _run_inline_background(run_id: str) -> None:
    db = SessionLocal()
    try:
        ExecutionService.run_inline(db, run_id)
    finally:
        db.close()


@router.post("", response_model=ExecutionRunResponse, status_code=status.HTTP_201_CREATED)
def create_run(
    payload: RunCreateRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
) -> ExecutionRunResponse:
    goal = db.get(Goal, payload.goal_id)
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")

    run = ExecutionService.create_run(db, goal=goal, model_override=payload.model_override)
    settings = get_settings()
    if settings.execution_mode == "celery":
        execute_run_task.delay(run.id)
        run = ExecutionService.get_run_or_404(db, run.id)
    elif settings.execution_mode == "queue":
        background_tasks.add_task(_run_inline_background, run.id)
        run = ExecutionService.get_run_or_404(db, run.id)
    else:
        run = ExecutionService.run_inline(db, run.id)

    return to_run_response(run)


@router.get("", response_model=list[ExecutionRunResponse])
def list_runs(
    status_filter: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
) -> list[ExecutionRunResponse]:
    runs = ExecutionService.list_runs(db, status=status_filter)
    return [to_run_response(run) for run in runs]


@router.get("/{run_id}", response_model=ExecutionRunResponse)
def get_run(run_id: str, db: Session = Depends(get_db)) -> ExecutionRunResponse:
    try:
        run = ExecutionService.get_run_or_404(db, run_id)
    except ValueError as error:
        raise HTTPException(status_code=404, detail="Run not found") from error
    return to_run_response(run)


@router.post("/{run_id}/cancel", response_model=ExecutionRunResponse)
def cancel_run(run_id: str, db: Session = Depends(get_db)) -> ExecutionRunResponse:
    try:
        run = ExecutionService.cancel_run(db, run_id)
    except ValueError as error:
        raise HTTPException(status_code=404, detail="Run not found") from error
    return to_run_response(run)


@router.post("/{run_id}/retry", response_model=ExecutionRunResponse)
def retry_run(
    run_id: str,
    payload: RetryRunRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
) -> ExecutionRunResponse:
    try:
        run = ExecutionService.retry_run(db, run_id, from_step_index=payload.from_step_index)
    except ValueError as error:
        raise HTTPException(status_code=404, detail="Run not found") from error

    settings = get_settings()
    if settings.execution_mode == "celery":
        execute_run_task.delay(run.id)
        run = ExecutionService.get_run_or_404(db, run.id)
    elif settings.execution_mode == "queue":
        background_tasks.add_task(_run_inline_background, run.id)
        run = ExecutionService.get_run_or_404(db, run.id)
    else:
        run = ExecutionService.run_inline(db, run.id)
    return to_run_response(run)
