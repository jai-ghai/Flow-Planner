from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.models import ConnectionStatus, MCPConnection
from app.schemas.mcp import (
    MCPAppCatalogItem,
    MCPConnectionCreateRequest,
    MCPConnectionResponse,
    MCPExecuteRequest,
    MCPExecuteResponse,
    MCPHealthResponse,
    MCPConnectionUpdateRequest,
)
from app.services.integration_catalog import get_mcp_app_catalog
from app.services.mcp_runtime import MCPRuntimeError, MCPRuntimeService

router = APIRouter(prefix="/mcp/connections", tags=["mcp"])


def _to_connection_status(value: str) -> ConnectionStatus:
    mapping = {
        "connected": ConnectionStatus.CONNECTED,
        "disconnected": ConnectionStatus.DISCONNECTED,
        "auth_failed": ConnectionStatus.AUTH_FAILED,
        "rate_limited": ConnectionStatus.RATE_LIMITED,
    }
    return mapping.get(value, ConnectionStatus.DISCONNECTED)


@router.get("/catalog", response_model=list[MCPAppCatalogItem])
def list_mcp_catalog() -> list[MCPAppCatalogItem]:
    return get_mcp_app_catalog()


@router.get("", response_model=list[MCPConnectionResponse])
def list_connections(db: Session = Depends(get_db)) -> list[MCPConnectionResponse]:
    rows = db.query(MCPConnection).order_by(MCPConnection.created_at.desc()).all()
    return [MCPConnectionResponse.model_validate(row) for row in rows]


@router.post("", response_model=MCPConnectionResponse, status_code=status.HTTP_201_CREATED)
def create_connection(
    payload: MCPConnectionCreateRequest,
    db: Session = Depends(get_db),
) -> MCPConnectionResponse:
    existing = db.query(MCPConnection).filter(MCPConnection.name == payload.name).first()
    if existing:
        raise HTTPException(status_code=409, detail="MCP connection with this name already exists")

    row = MCPConnection(**payload.model_dump(), status=ConnectionStatus.DISCONNECTED)
    db.add(row)
    db.commit()
    db.refresh(row)
    health_status, _, _ = MCPRuntimeService.health_check(row)
    row.status = _to_connection_status(health_status)
    db.commit()
    db.refresh(row)
    return MCPConnectionResponse.model_validate(row)


@router.patch("/{connection_id}", response_model=MCPConnectionResponse)
def update_connection(
    connection_id: str,
    payload: MCPConnectionUpdateRequest,
    db: Session = Depends(get_db),
) -> MCPConnectionResponse:
    row = db.get(MCPConnection, connection_id)
    if not row:
        raise HTTPException(status_code=404, detail="Connection not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(row, key, value)
    db.commit()
    db.refresh(row)
    return MCPConnectionResponse.model_validate(row)


@router.delete("/{connection_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_connection(connection_id: str, db: Session = Depends(get_db)) -> None:
    row = db.get(MCPConnection, connection_id)
    if not row:
        raise HTTPException(status_code=404, detail="Connection not found")
    db.delete(row)
    db.commit()


@router.get("/{connection_id}/health", response_model=MCPHealthResponse)
def check_connection_health(connection_id: str, db: Session = Depends(get_db)) -> MCPHealthResponse:
    row = db.get(MCPConnection, connection_id)
    if not row:
        raise HTTPException(status_code=404, detail="Connection not found")

    status_value, latency_ms, detail = MCPRuntimeService.health_check(row)
    row.status = _to_connection_status(status_value)
    db.commit()
    db.refresh(row)

    return MCPHealthResponse(
        connection_id=row.id,
        status=row.status.value if hasattr(row.status, "value") else str(row.status),
        latency_ms=latency_ms,
        detail=detail,
    )


@router.post("/{connection_id}/execute", response_model=MCPExecuteResponse)
def execute_connection_tool(
    connection_id: str,
    payload: MCPExecuteRequest,
    db: Session = Depends(get_db),
) -> MCPExecuteResponse:
    row = db.get(MCPConnection, connection_id)
    if not row:
        raise HTTPException(status_code=404, detail="Connection not found")

    try:
        output = MCPRuntimeService.invoke(row, tool=payload.tool, arguments=payload.arguments)
    except MCPRuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error

    return MCPExecuteResponse(connection_id=row.id, tool=payload.tool, output=output)
