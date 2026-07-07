import json
from collections.abc import AsyncIterator

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.database import async_session_maker, get_db
from app.models.chat import Chat
from app.models.enums import MessageRole
from app.models.message import Message
from app.models.model import Model
from app.schemas.chat import ChatCreate, ChatResponse, ChatUpdate, MessageCreate, MessageResponse
from app.services import create_hf_service
from app.services.hf_inference import HuggingFaceService

router = APIRouter(prefix="/chats", tags=["Chats"])


@router.get("", response_model=list[ChatResponse])
async def list_chats(db: AsyncSession = Depends(get_db)) -> list[ChatResponse]:
    result = await db.execute(select(Chat).order_by(Chat.created_at.desc()))
    return list(result.scalars().all())


@router.post("", response_model=ChatResponse, status_code=status.HTTP_201_CREATED)
async def create_chat(payload: ChatCreate, db: AsyncSession = Depends(get_db)) -> ChatResponse:
    model_result = await db.execute(select(Model).where(Model.id == payload.model_id, Model.is_active.is_(True)))
    if not model_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Активная модель не найдена")

    chat = Chat(model_id=payload.model_id, title=payload.title)
    db.add(chat)
    await db.flush()
    await db.refresh(chat)
    return chat


@router.get("/{chat_id}", response_model=ChatResponse)
async def get_chat(chat_id: int, db: AsyncSession = Depends(get_db)) -> ChatResponse:
    result = await db.execute(select(Chat).where(Chat.id == chat_id))
    chat = result.scalar_one_or_none()
    if not chat:
        raise HTTPException(status_code=404, detail="Чат не найден")
    return chat


@router.patch("/{chat_id}", response_model=ChatResponse)
async def update_chat(
    chat_id: int,
    payload: ChatUpdate,
    db: AsyncSession = Depends(get_db),
) -> ChatResponse:
    result = await db.execute(select(Chat).where(Chat.id == chat_id))
    chat = result.scalar_one_or_none()
    if not chat:
        raise HTTPException(status_code=404, detail="Чат не найден")

    chat.title = payload.title
    await db.flush()
    await db.refresh(chat)
    return chat


@router.delete("/{chat_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_chat(chat_id: int, db: AsyncSession = Depends(get_db)) -> None:
    result = await db.execute(select(Chat).where(Chat.id == chat_id))
    chat = result.scalar_one_or_none()
    if not chat:
        raise HTTPException(status_code=404, detail="Чат не найден")
    await db.delete(chat)


@router.get("/{chat_id}/messages", response_model=list[MessageResponse])
async def list_messages(chat_id: int, db: AsyncSession = Depends(get_db)) -> list[MessageResponse]:
    chat_result = await db.execute(select(Chat).where(Chat.id == chat_id))
    if not chat_result.scalar_one_or_none():
        raise HTTPException(status_code=404, detail="Чат не найден")

    result = await db.execute(
        select(Message).where(Message.chat_id == chat_id).order_by(Message.created_at)
    )
    return list(result.scalars().all())


async def _load_chat_context(session: AsyncSession, chat_id: int) -> tuple[Chat, Model]:
    result = await session.execute(
        select(Chat).options(selectinload(Chat.messages), selectinload(Chat.model)).where(Chat.id == chat_id)
    )
    chat = result.scalar_one_or_none()
    if not chat:
        raise HTTPException(status_code=404, detail="Чат не найден")

    model = chat.model
    if not model or not model.is_active:
        raise HTTPException(status_code=400, detail="Модель чата недоступна")

    return chat, model


def _sse_event(data: dict | str) -> str:
    if isinstance(data, str):
        return f"data: {data}\n\n"
    return f"data: {json.dumps(data, ensure_ascii=False)}\n\n"


@router.post("/{chat_id}/messages")
async def send_message(chat_id: int, payload: MessageCreate) -> StreamingResponse:
    async def event_generator() -> AsyncIterator[str]:
        async with async_session_maker() as session:
            try:
                chat, model = await _load_chat_context(session, chat_id)

                hf_service = await create_hf_service(session)
                if not hf_service:
                    yield _sse_event({"error": "API ключ Hugging Face не настроен"})
                    yield _sse_event("[DONE]")
                    return

                user_message = Message(
                    chat_id=chat.id,
                    role=MessageRole.USER,
                    content=payload.content,
                )
                session.add(user_message)

                if chat.title == "Новый чат":
                    chat.title = payload.content[:50] + ("..." if len(payload.content) > 50 else "")

                await session.commit()
                await session.refresh(user_message)

                yield _sse_event({"type": "user_message", "message": MessageResponse.model_validate(user_message).model_dump(mode="json")})

                history: list[tuple[MessageRole, str]] = [
                    (msg.role, msg.content) for msg in chat.messages
                ]
                history.append((MessageRole.USER, payload.content))
                hf_messages = HuggingFaceService.build_hf_messages(history)

                full_response = ""
                try:
                    async for token in hf_service.stream_chat_completion(model.hf_model_id, hf_messages):
                        full_response += token
                        yield _sse_event({"type": "token", "content": token})
                except Exception as exc:
                    yield _sse_event({"type": "error", "error": str(exc)})
                    yield _sse_event("[DONE]")
                    return

                assistant_message = Message(
                    chat_id=chat.id,
                    role=MessageRole.ASSISTANT,
                    content=full_response,
                )
                session.add(assistant_message)
                await session.commit()
                await session.refresh(assistant_message)

                yield _sse_event(
                    {
                        "type": "assistant_message",
                        "message": MessageResponse.model_validate(assistant_message).model_dump(mode="json"),
                    }
                )
                yield _sse_event("[DONE]")
            except HTTPException as exc:
                yield _sse_event({"type": "error", "error": exc.detail})
                yield _sse_event("[DONE]")
            except Exception as exc:
                await session.rollback()
                yield _sse_event({"type": "error", "error": str(exc)})
                yield _sse_event("[DONE]")

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )
