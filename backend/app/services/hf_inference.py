from collections.abc import AsyncIterator

from huggingface_hub import AsyncInferenceClient

from app.models.enums import MessageRole


def mask_api_key(key: str) -> str:
    if len(key) <= 8:
        return "****"
    return f"{key[:4]}...{key[-4:]}"


class HuggingFaceService:
    def __init__(self, api_token: str) -> None:
        self._client = AsyncInferenceClient(token=api_token)

    async def stream_chat_completion(
        self,
        model_id: str,
        messages: list[dict[str, str]],
    ) -> AsyncIterator[str]:
        stream = await self._client.chat_completion(
            messages=messages,
            model=model_id,
            stream=True,
            max_tokens=2048,
        )

        async for chunk in stream:
            if not chunk.choices:
                continue
            delta = chunk.choices[0].delta
            if delta and delta.content:
                yield delta.content

    @staticmethod
    def build_hf_messages(
        history: list[tuple[MessageRole, str]],
    ) -> list[dict[str, str]]:
        return [{"role": role.value, "content": content} for role, content in history]
