from datetime import datetime
from pydantic import BaseModel


class ConnectURLResponse(BaseModel):
    provider: str
    authorization_url: str
    state: str


class IntegrationStatusResponse(BaseModel):
    provider: str
    connected: bool
    expires_at: datetime | None
