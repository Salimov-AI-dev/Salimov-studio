from datetime import datetime

from pydantic import BaseModel, Field

from app.models.enums import MessageRole


class ChatCreate(BaseModel):
    model_id: int
    title: str = Field(default="Новый чат", max_length=256)


class ChatUpdate(BaseModel):
    title: str = Field(..., min_length=1, max_length=256)


class ChatResponse(BaseModel):
    id: int
    model_id: int
    title: str
    created_at: datetime

    model_config = {"from_attributes": True}


class MessageCreate(BaseModel):
    content: str = Field(..., min_length=1)


class MessageResponse(BaseModel):
    id: int
    chat_id: int
    role: MessageRole
    content: str
    created_at: datetime

    model_config = {"from_attributes": True}
