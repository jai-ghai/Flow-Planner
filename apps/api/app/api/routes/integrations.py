from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.models import IntegrationCredential
from app.schemas.integrations import ConnectURLResponse, IntegrationStatusResponse
from app.services.google_drive import GoogleDriveService, GoogleDriveServiceError

router = APIRouter(prefix="/integrations/google-drive", tags=["integrations"])


def _encrypt(value: str) -> str:
    return f"enc::{value}"


@router.get("/connect-url", response_model=ConnectURLResponse)
def get_google_drive_connect_url() -> ConnectURLResponse:
    try:
        url, state = GoogleDriveService.build_connect_url()
    except GoogleDriveServiceError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    return ConnectURLResponse(provider="google_drive", authorization_url=url, state=state)


@router.get("/callback")
def google_drive_callback(
    code: str = Query(...),
    state: str = Query(...),
    db: Session = Depends(get_db),
) -> dict:
    try:
        access_token, refresh_token, expires_at = GoogleDriveService.exchange_code_for_tokens(code)
    except GoogleDriveServiceError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error

    credential = (
        db.query(IntegrationCredential).filter(IntegrationCredential.provider == "google_drive").first()
    )
    if not credential:
        credential = IntegrationCredential(
            provider="google_drive",
            access_token_encrypted=_encrypt(access_token),
            refresh_token_encrypted=_encrypt(refresh_token) if refresh_token else None,
            expires_at=expires_at,
            provider_metadata={"oauth_state": state},
        )
        db.add(credential)
    else:
        credential.access_token_encrypted = _encrypt(access_token)
        credential.refresh_token_encrypted = _encrypt(refresh_token) if refresh_token else credential.refresh_token_encrypted
        credential.expires_at = expires_at
        metadata = credential.provider_metadata or {}
        metadata["oauth_state"] = state
        credential.provider_metadata = metadata

    db.commit()
    return {"status": "connected", "provider": "google_drive"}


@router.get("/status", response_model=IntegrationStatusResponse)
def google_drive_status(db: Session = Depends(get_db)) -> IntegrationStatusResponse:
    credential = (
        db.query(IntegrationCredential).filter(IntegrationCredential.provider == "google_drive").first()
    )
    return IntegrationStatusResponse(
        provider="google_drive",
        connected=credential is not None,
        expires_at=credential.expires_at if credential else None,
    )
