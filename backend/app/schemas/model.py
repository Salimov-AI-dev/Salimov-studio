from datetime import datetime

from pydantic import BaseModel, Field


class ModelCreate(BaseModel):
    hf_model_id: str = Field(..., min_length=1, max_length=256, examples=["meta-llama/Llama-3-8B-Instruct"])
    display_name: str = Field(..., min_length=1, max_length=256)


class ModelUpdate(BaseModel):
    display_name: str | None = Field(None, min_length=1, max_length=256)
    is_active: bool | None = None


class ModelResponse(BaseModel):
    id: int
    hf_model_id: str
    display_name: str
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}
