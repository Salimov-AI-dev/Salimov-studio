from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.database import get_db
from app.models.model import Model
from app.schemas.model import ModelCreate, ModelResponse, ModelUpdate

router = APIRouter(prefix="/models", tags=["Models"])


@router.get("", response_model=list[ModelResponse])
async def list_models(db: AsyncSession = Depends(get_db)) -> list[ModelResponse]:
    result = await db.execute(select(Model).order_by(Model.created_at.desc()))
    return list(result.scalars().all())


@router.post("", response_model=ModelResponse, status_code=status.HTTP_201_CREATED)
async def create_model(payload: ModelCreate, db: AsyncSession = Depends(get_db)) -> ModelResponse:
    existing = await db.execute(select(Model).where(Model.hf_model_id == payload.hf_model_id))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Модель с таким ID уже существует")

    model = Model(
        hf_model_id=payload.hf_model_id,
        display_name=payload.display_name,
        is_active=True,
    )
    db.add(model)
    await db.flush()
    await db.refresh(model)
    return model


@router.patch("/{model_id}", response_model=ModelResponse)
async def update_model(
    model_id: int,
    payload: ModelUpdate,
    db: AsyncSession = Depends(get_db),
) -> ModelResponse:
    result = await db.execute(select(Model).where(Model.id == model_id))
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Модель не найдена")

    if payload.display_name is not None:
        model.display_name = payload.display_name
    if payload.is_active is not None:
        model.is_active = payload.is_active

    await db.flush()
    await db.refresh(model)
    return model


@router.delete("/{model_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_model(model_id: int, db: AsyncSession = Depends(get_db)) -> None:
    result = await db.execute(select(Model).where(Model.id == model_id))
    model = result.scalar_one_or_none()
    if not model:
        raise HTTPException(status_code=404, detail="Модель не найдена")
    await db.delete(model)
