from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.api_key import ApiKey
from app.models.enums import Provider
from app.schemas.api_key import ApiKeyCreate, ApiKeyResponse
from app.services.hf_inference import mask_api_key

router = APIRouter(prefix="/api-keys", tags=["API Keys"])


@router.get("", response_model=list[ApiKeyResponse])
async def list_api_keys(db: AsyncSession = Depends(get_db)) -> list[ApiKeyResponse]:
    result = await db.execute(select(ApiKey).order_by(ApiKey.created_at.desc()))
    keys = result.scalars().all()
    return [
        ApiKeyResponse(
            id=key.id,
            provider=key.provider,
            key_masked=mask_api_key(key.key_value),
            created_at=key.created_at,
        )
        for key in keys
    ]


@router.post("", response_model=ApiKeyResponse, status_code=status.HTTP_201_CREATED)
async def create_api_key(payload: ApiKeyCreate, db: AsyncSession = Depends(get_db)) -> ApiKeyResponse:
    if payload.provider != Provider.HUGGINGFACE:
        raise HTTPException(status_code=400, detail="Поддерживается только провайдер huggingface")

    api_key = ApiKey(provider=payload.provider, key_value=payload.key_value)
    db.add(api_key)
    await db.flush()
    await db.refresh(api_key)

    return ApiKeyResponse(
        id=api_key.id,
        provider=api_key.provider,
        key_masked=mask_api_key(api_key.key_value),
        created_at=api_key.created_at,
    )


@router.delete("/{key_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_api_key(key_id: int, db: AsyncSession = Depends(get_db)) -> None:
    result = await db.execute(select(ApiKey).where(ApiKey.id == key_id))
    api_key = result.scalar_one_or_none()
    if not api_key:
        raise HTTPException(status_code=404, detail="API ключ не найден")
    await db.delete(api_key)
