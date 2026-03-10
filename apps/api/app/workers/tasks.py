from app.db.session import SessionLocal
from app.services.execution import ExecutionService
from app.workers.celery_app import celery_app


@celery_app.task(name="execute_run_task")
def execute_run_task(run_id: str) -> str:
    db = SessionLocal()
    try:
        ExecutionService.run_inline(db, run_id)
        return run_id
    finally:
        db.close()
