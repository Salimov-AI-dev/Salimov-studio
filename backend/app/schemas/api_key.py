from datetime import datetime

from pydantic import BaseModel, Field

from app.models.enums import Provider


class ApiKeyCreate(BaseModel):
    provider: Provider = Provider.HUGGINGFACE
    key_value: str = Field(..., min_length=1, max_length=512)


class ApiKeyResponse(BaseModel):
    id: int
    provider: Provider
    key_masked: str
    created_at: datetime

    model_config = {"from_attributes": True}
