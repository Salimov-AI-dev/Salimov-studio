from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.api_key import ApiKey
from app.models.enums import Provider
from app.services.hf_inference import HuggingFaceService, mask_api_key


async def get_huggingface_token(db: AsyncSession) -> str | None:
    result = await db.execute(
        select(ApiKey)
        .where(ApiKey.provider == Provider.HUGGINGFACE)
        .order_by(ApiKey.created_at.desc())
        .limit(1)
    )
    api_key = result.scalar_one_or_none()
    return api_key.key_value if api_key else None


def to_api_key_response(api_key: ApiKey) -> dict:
    return {
        "id": api_key.id,
        "provider": api_key.provider,
        "key_masked": mask_api_key(api_key.key_value),
        "created_at": api_key.created_at,
    }


async def create_hf_service(db: AsyncSession) -> HuggingFaceService | None:
    token = await get_huggingface_token(db)
    if not token:
        return None
    return HuggingFaceService(token)
