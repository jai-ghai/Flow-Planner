import secrets
import json
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

import httpx

from app.core.config import get_settings


class GoogleDriveServiceError(Exception):
    pass


class GoogleDriveService:
    @staticmethod
    def build_connect_url() -> tuple[str, str]:
        settings = get_settings()
        if not settings.google_client_id:
            raise GoogleDriveServiceError("GOOGLE_CLIENT_ID is not configured")

        state = secrets.token_urlsafe(24)
        query = urlencode(
            {
                "client_id": settings.google_client_id,
                "redirect_uri": settings.google_redirect_uri,
                "response_type": "code",
                "scope": "https://www.googleapis.com/auth/drive.file",
                "access_type": "offline",
                "prompt": "consent",
                "state": state,
            }
        )
        return f"https://accounts.google.com/o/oauth2/v2/auth?{query}", state

    @staticmethod
    def exchange_code_for_tokens(code: str) -> tuple[str, str | None, datetime | None]:
        settings = get_settings()
        if not settings.google_client_id or not settings.google_client_secret:
            raise GoogleDriveServiceError("Google OAuth credentials are not configured")

        payload = {
            "code": code,
            "client_id": settings.google_client_id,
            "client_secret": settings.google_client_secret,
            "redirect_uri": settings.google_redirect_uri,
            "grant_type": "authorization_code",
        }
        try:
            with httpx.Client(timeout=settings.request_timeout_seconds) as client:
                response = client.post("https://oauth2.googleapis.com/token", data=payload)
                response.raise_for_status()
                data = response.json()
        except httpx.HTTPError as error:
            raise GoogleDriveServiceError(f"Google token exchange failed: {error}") from error

        access_token = data.get("access_token")
        refresh_token = data.get("refresh_token")
        expires_in = data.get("expires_in")
        if not access_token:
            raise GoogleDriveServiceError("Google token response missing access_token")

        expires_at = None
        if expires_in:
            expires_at = datetime.now(timezone.utc) + timedelta(seconds=int(expires_in))
        return access_token, refresh_token, expires_at

    @staticmethod
    def upload_file(
        access_token: str,
        filename: str,
        content_type: str,
        data: bytes,
        folder_id: str | None = None,
    ) -> str:
        metadata: dict[str, object] = {"name": filename}
        if folder_id:
            metadata["parents"] = [folder_id]

        files = {
            "metadata": ("metadata.json", json.dumps(metadata), "application/json"),
            "file": (filename, data, content_type),
        }
        headers = {"Authorization": f"Bearer {access_token}"}

        try:
            with httpx.Client(timeout=60.0) as client:
                response = client.post(
                    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",
                    files=files,
                    headers=headers,
                )
                response.raise_for_status()
                payload = response.json()
        except httpx.HTTPError as error:
            raise GoogleDriveServiceError(f"Google Drive upload failed: {error}") from error

        external_id = payload.get("id")
        if not external_id:
            raise GoogleDriveServiceError("Google Drive response missing file id")
        return external_id
