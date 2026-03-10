from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.models.models import ModelConfig, ModelStatus
from app.schemas.model_registry import (
    ModelCreateRequest,
    ModelResponse,
    ModelTestRequest,
    ModelTestResponse,
    ModelUpdateRequest,
)
from app.services.model_runtime import ModelRuntimeService

router = APIRouter(prefix="/models", tags=["models"])


def _fake_encrypt(value: str) -> str:
    # TODO: replace with KMS-backed encryption in production.
    return f"enc::{value}"


def _fake_decrypt(value: str) -> str:
    if value.startswith("enc::"):
        return value[len("enc::") :]
    return value


@router.get("", response_model=list[ModelResponse])
def list_models(db: Session = Depends(get_db)) -> list[ModelResponse]:
    rows = db.query(ModelConfig).order_by(ModelConfig.created_at.desc()).all()
    return [ModelResponse.model_validate(row) for row in rows]


@router.post("", response_model=ModelResponse, status_code=status.HTTP_201_CREATED)
def create_model(payload: ModelCreateRequest, db: Session = Depends(get_db)) -> ModelResponse:
    if payload.is_default:
        db.query(ModelConfig).update({"is_default": False})

    row = ModelConfig(
        provider=payload.provider,
        model_name=payload.model_name,
        api_key_encrypted=_fake_encrypt(payload.api_key),
        is_default=payload.is_default,
        status=ModelStatus.ACTIVE,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return ModelResponse.model_validate(row)


@router.patch("/{model_id}", response_model=ModelResponse)
def update_model(
    model_id: str,
    payload: ModelUpdateRequest,
    db: Session = Depends(get_db),
) -> ModelResponse:
    row = db.get(ModelConfig, model_id)
    if not row:
        raise HTTPException(status_code=404, detail="Model not found")

    data = payload.model_dump(exclude_unset=True)
    if "api_key" in data:
        row.api_key_encrypted = _fake_encrypt(data.pop("api_key"))
    if data.get("is_default") is True:
        db.query(ModelConfig).update({"is_default": False})
    for key, value in data.items():
        setattr(row, key, value)

    db.commit()
    db.refresh(row)
    return ModelResponse.model_validate(row)


@router.delete("/{model_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_model(model_id: str, db: Session = Depends(get_db)) -> None:
    row = db.get(ModelConfig, model_id)
    if not row:
        raise HTTPException(status_code=404, detail="Model not found")
    db.delete(row)
    db.commit()


@router.post("/test", response_model=ModelTestResponse)
def test_model(payload: ModelTestRequest) -> ModelTestResponse:
    ok, detail = ModelRuntimeService.test_provider(
        provider=payload.provider,
        model_name=payload.model_name,
        api_key=payload.api_key,
    )
    return ModelTestResponse(
        provider=payload.provider,
        model_name=payload.model_name,
        status="ok" if ok else "failed",
        detail=detail,
    )


@router.post("/{model_id}/test", response_model=ModelTestResponse)
def test_saved_model(model_id: str, db: Session = Depends(get_db)) -> ModelTestResponse:
    row = db.get(ModelConfig, model_id)
    if not row:
        raise HTTPException(status_code=404, detail="Model not found")
    ok, detail = ModelRuntimeService.test_provider(
        provider=row.provider,
        model_name=row.model_name,
        api_key=_fake_decrypt(row.api_key_encrypted),
    )
    return ModelTestResponse(
        provider=row.provider,
        model_name=row.model_name,
        status="ok" if ok else "failed",
        detail=detail,
    )
