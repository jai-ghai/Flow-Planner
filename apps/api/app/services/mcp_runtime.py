import time

import httpx

from app.core.config import get_settings
from app.models.models import MCPConnection


class MCPRuntimeError(Exception):
    pass


class MCPRuntimeService:
    @staticmethod
    def _headers(connection: MCPConnection) -> dict[str, str]:
        headers: dict[str, str] = {"Content-Type": "application/json"}
        auth_data = connection.auth_data or {}

        if connection.auth_type == "api_key":
            header_name = auth_data.get("header_name", "Authorization")
            token = auth_data.get("api_key") or auth_data.get("token", "")
            if token:
                headers[header_name] = token if header_name.lower() != "authorization" else f"Bearer {token}"
        elif connection.auth_type == "oauth2":
            token = auth_data.get("access_token", "")
            if token:
                headers["Authorization"] = f"Bearer {token}"

        for key, value in auth_data.get("headers", {}).items():
            headers[str(key)] = str(value)
        return headers

    @staticmethod
    def health_check(connection: MCPConnection) -> tuple[str, int | None, str | None]:
        settings = get_settings()
        url = connection.base_url.rstrip("/") + "/health"
        started = time.perf_counter()

        try:
            with httpx.Client(timeout=settings.request_timeout_seconds) as client:
                response = client.get(url, headers=MCPRuntimeService._headers(connection))
                latency_ms = int((time.perf_counter() - started) * 1000)
            if response.status_code < 400:
                return "connected", latency_ms, None
            return "auth_failed", latency_ms, f"health endpoint returned {response.status_code}"
        except httpx.HTTPError as error:
            return "disconnected", None, str(error)

    @staticmethod
    def invoke(connection: MCPConnection, tool: str, arguments: dict) -> dict:
        settings = get_settings()
        url = connection.base_url.rstrip("/") + "/invoke"
        payload = {"tool": tool, "arguments": arguments}

        try:
            with httpx.Client(timeout=settings.request_timeout_seconds) as client:
                response = client.post(url, json=payload, headers=MCPRuntimeService._headers(connection))
                response.raise_for_status()
                data = response.json()
        except httpx.HTTPError as error:
            raise MCPRuntimeError(f"MCP invocation failed: {error}") from error

        if not isinstance(data, dict):
            raise MCPRuntimeError("MCP response must be JSON object")
        return data
