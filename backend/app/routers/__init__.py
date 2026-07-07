from fastapi import APIRouter

from app.routers import api_keys, chats, models

api_router = APIRouter(prefix="/api")
api_router.include_router(api_keys.router)
api_router.include_router(models.router)
api_router.include_router(chats.router)
