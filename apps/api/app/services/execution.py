from datetime import datetime, timezone

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, selectinload

from app.models.models import (
    ConnectionStatus,
    ExecutionRun,
    ExecutionStep,
    Goal,
    GoalStatus,
    MCPConnection,
    ModelConfig,
    RunStatus,
    StepStatus,
)
from app.schemas.runs import ExecutionRunResponse
from app.services.mcp_runtime import MCPRuntimeError, MCPRuntimeService
from app.services.model_runtime import ModelRuntimeError, ModelRuntimeService


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class ExecutionService:
    @staticmethod
    def create_run(db: Session, goal: Goal, model_override: str | None = None) -> ExecutionRun:
        model_used = model_override or goal.recommended_model or "gemini-2.5-pro"
        run = ExecutionRun(
            goal_id=goal.id,
            status=RunStatus.READY,
            model_used=model_used,
            current_step_index=0,
            created_at=utc_now(),
        )
        db.add(run)
        db.flush()

        for index, step in enumerate(goal.plan):
            step_row = ExecutionStep(
                run_id=run.id,
                step_index=index,
                description=step.get("description", f"Step {index + 1}"),
                tool_used=step.get("tool_hint"),
                status=StepStatus.QUEUED,
                logs="",
            )
            db.add(step_row)

        goal.status = GoalStatus.RUNNING
        run.status = RunStatus.RUNNING
        run.started_at = utc_now()
        db.commit()
        return ExecutionService.get_run_or_404(db, run.id)

    @staticmethod
    def get_run_or_404(db: Session, run_id: str) -> ExecutionRun:
        stmt = (
            select(ExecutionRun)
            .where(ExecutionRun.id == run_id)
            .options(selectinload(ExecutionRun.steps))
        )
        run = db.execute(stmt).scalar_one_or_none()
        if not run:
            raise ValueError("run_not_found")
        run.steps.sort(key=lambda step: step.step_index)
        return run

    @staticmethod
    def list_runs(db: Session, status: str | None = None) -> list[ExecutionRun]:
        stmt = select(ExecutionRun).options(selectinload(ExecutionRun.steps))
        if status:
            stmt = stmt.where(ExecutionRun.status == status)
        runs = list(db.execute(stmt.order_by(ExecutionRun.created_at.desc())).scalars().all())
        for run in runs:
            run.steps.sort(key=lambda step: step.step_index)
        return runs

    @staticmethod
    def _resolve_model_api_key(db: Session, model_used: str) -> str | None:
        row = (
            db.query(ModelConfig)
            .filter(or_(ModelConfig.model_name == model_used, ModelConfig.is_default.is_(True)))
            .order_by(ModelConfig.is_default.desc(), ModelConfig.created_at.desc())
            .first()
        )
        if not row:
            return None
        if row.api_key_encrypted.startswith("enc::"):
            return row.api_key_encrypted[len("enc::") :]
        return row.api_key_encrypted

    @staticmethod
    def _find_connection_for_tool(db: Session, tool_name: str) -> MCPConnection | None:
        normalized = tool_name.lower()
        return (
            db.query(MCPConnection)
            .filter(
                func.lower(MCPConnection.name) == normalized,
                MCPConnection.status == ConnectionStatus.CONNECTED,
            )
            .first()
        )

    @staticmethod
    def run_inline(db: Session, run_id: str) -> ExecutionRun:
        run = ExecutionService.get_run_or_404(db, run_id)
        if run.status in {RunStatus.CANCELLED, RunStatus.COMPLETED}:
            return run

        goal = db.get(Goal, run.goal_id)
        model_key = ExecutionService._resolve_model_api_key(db, run.model_used)

        for step in sorted(run.steps, key=lambda item: item.step_index):
            if run.status == RunStatus.CANCELLED:
                break

            step.status = StepStatus.RUNNING
            step.logs = f"Starting step {step.step_index + 1}"
            run.current_step_index = step.step_index
            db.commit()

            try:
                tool_name = (step.tool_used or "").strip()
                if tool_name:
                    connection = ExecutionService._find_connection_for_tool(db, tool_name)
                    if not connection:
                        raise MCPRuntimeError(f"No connected MCP server for tool '{tool_name}'")
                    output = MCPRuntimeService.invoke(
                        connection=connection,
                        tool=tool_name,
                        arguments={
                            "goal_id": run.goal_id,
                            "run_id": run.id,
                            "step_index": step.step_index,
                            "instruction": step.description,
                        },
                    )
                    step.logs = f"MCP '{tool_name}' output: {output}"
                else:
                    text = ModelRuntimeService.generate_text(
                        prompt=(
                            f"Goal: {goal.prompt if goal else ''}\n"
                            f"Execute this step and return concise operational output:\n{step.description}"
                        ),
                        model_name=run.model_used,
                        api_key=model_key,
                    )
                    step.logs = text

                step.status = StepStatus.COMPLETED
                db.commit()
            except (MCPRuntimeError, ModelRuntimeError, Exception) as error:
                step.status = StepStatus.FAILED
                step.logs = f"Execution failed: {error}"
                run.status = RunStatus.FAILED
                run.ended_at = utc_now()
                if goal:
                    goal.status = GoalStatus.FAILED
                db.commit()
                return ExecutionService.get_run_or_404(db, run_id)

        if run.status != RunStatus.CANCELLED:
            run.status = RunStatus.COMPLETED
            run.ended_at = utc_now()
            if goal:
                goal.status = GoalStatus.COMPLETED
            db.commit()

        return ExecutionService.get_run_or_404(db, run_id)

    @staticmethod
    def cancel_run(db: Session, run_id: str) -> ExecutionRun:
        run = ExecutionService.get_run_or_404(db, run_id)
        if run.status in {RunStatus.COMPLETED, RunStatus.FAILED, RunStatus.CANCELLED}:
            return run

        run.status = RunStatus.CANCELLED
        run.ended_at = utc_now()
        for step in run.steps:
            if step.status in {StepStatus.QUEUED, StepStatus.RUNNING, StepStatus.RETRYING}:
                step.status = StepStatus.FAILED
                step.logs = "Cancelled by user."

        goal = db.get(Goal, run.goal_id)
        if goal:
            goal.status = GoalStatus.CANCELLED

        db.commit()
        return ExecutionService.get_run_or_404(db, run_id)

    @staticmethod
    def retry_run(db: Session, run_id: str, from_step_index: int | None = None) -> ExecutionRun:
        run = ExecutionService.get_run_or_404(db, run_id)
        start_index = from_step_index

        if start_index is None:
            failed = next((step for step in run.steps if step.status == StepStatus.FAILED), None)
            start_index = failed.step_index if failed else 0

        for step in run.steps:
            if step.step_index >= start_index:
                step.status = StepStatus.QUEUED
                step.logs = "Queued for retry"

        run.status = RunStatus.RUNNING
        run.ended_at = None
        db.commit()
        return ExecutionService.get_run_or_404(db, run_id)


def to_run_response(run: ExecutionRun) -> ExecutionRunResponse:
    return ExecutionRunResponse.model_validate(run)
