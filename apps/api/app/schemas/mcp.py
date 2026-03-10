from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class MCPConnectionCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    base_url: str = Field(min_length=8, max_length=300)
    auth_type: Literal["oauth2", "api_key", "none"] = "api_key"
    auth_data: dict = Field(default_factory=dict)
    scopes: list[str] = Field(default_factory=list)


class MCPConnectionUpdateRequest(BaseModel):
    base_url: Optional[str] = None
    auth_type: Optional[Literal["oauth2", "api_key", "none"]] = None
    auth_data: Optional[dict] = None
    scopes: Optional[list[str]] = None
    status: Optional[str] = None


class MCPConnectionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    base_url: str
    auth_type: str
    scopes: list[str]
    status: str
    created_at: datetime
    updated_at: datetime


class MCPHealthResponse(BaseModel):
    connection_id: str
    status: str
    latency_ms: int | None = None
    detail: str | None = None


class MCPExecuteRequest(BaseModel):
    tool: str = Field(min_length=1, max_length=120)
    arguments: dict = Field(default_factory=dict)


class MCPExecuteResponse(BaseModel):
    connection_id: str
    tool: str
    output: dict


class MCPAppCatalogItem(BaseModel):
    slug: str
    name: str
    tool_slug: str
    category: str
    description: str
    default_auth_type: Literal["oauth2", "api_key", "none"]
    connect_url_hint: str | None = None
