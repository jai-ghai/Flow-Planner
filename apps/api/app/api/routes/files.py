from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.models import FileAsset, FileStatus, IntegrationCredential
from app.schemas.files import FileAssetResponse, FileUploadToDriveRequest, FileUploadToDriveResponse
from app.services.google_drive import GoogleDriveService, GoogleDriveServiceError
from app.services.storage import StorageService

router = APIRouter(prefix="/files", tags=["files"])


def _decrypt(value: str) -> str:
    return value[len("enc::") :] if value.startswith("enc::") else value


@router.post("/upload", response_model=FileAssetResponse, status_code=status.HTTP_201_CREATED)
async def upload_file(file: UploadFile = File(...), db: Session = Depends(get_db)) -> FileAssetResponse:
    if not file.filename:
        raise HTTPException(status_code=400, detail="File name missing")

    storage_dir = StorageService.ensure_storage_dir()
    payload = await file.read()
    destination = storage_dir / f"{Path(file.filename).stem}-{len(payload)}{Path(file.filename).suffix}"
    destination.write_bytes(payload)

    row = FileAsset(
        filename=file.filename,
        content_type=file.content_type or "application/octet-stream",
        size_bytes=len(payload),
        storage_path=str(destination),
        provider="local",
        status=FileStatus.STORED,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return FileAssetResponse.model_validate(row)


@router.get("", response_model=list[FileAssetResponse])
def list_files(db: Session = Depends(get_db)) -> list[FileAssetResponse]:
    rows = db.query(FileAsset).order_by(FileAsset.created_at.desc()).all()
    return [FileAssetResponse.model_validate(row) for row in rows]


@router.post("/{file_id}/google-drive", response_model=FileUploadToDriveResponse)
def upload_file_to_google_drive(
    file_id: str,
    payload: FileUploadToDriveRequest,
    db: Session = Depends(get_db),
) -> FileUploadToDriveResponse:
    row = db.get(FileAsset, file_id)
    if not row:
        raise HTTPException(status_code=404, detail="File not found")

    credential = (
        db.query(IntegrationCredential).filter(IntegrationCredential.provider == "google_drive").first()
    )
    if not credential:
        raise HTTPException(status_code=400, detail="Google Drive is not connected")

    access_token = _decrypt(credential.access_token_encrypted)
    file_bytes = Path(row.storage_path).read_bytes()

    try:
        external_id = GoogleDriveService.upload_file(
            access_token=access_token,
            filename=row.filename,
            content_type=row.content_type,
            data=file_bytes,
            folder_id=payload.folder_id,
        )
    except GoogleDriveServiceError as error:
        row.status = FileStatus.FAILED
        db.commit()
        raise HTTPException(status_code=502, detail=str(error)) from error

    row.provider = "google_drive"
    row.external_id = external_id
    row.status = FileStatus.UPLOADED
    db.commit()
    db.refresh(row)
    return FileUploadToDriveResponse(
        file_id=row.id,
        provider="google_drive",
        external_id=external_id,
        status=row.status.value if hasattr(row.status, "value") else str(row.status),
    )
