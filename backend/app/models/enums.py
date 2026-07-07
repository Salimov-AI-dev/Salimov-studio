import enum


class Provider(str, enum.Enum):
    HUGGINGFACE = "huggingface"


class MessageRole(str, enum.Enum):
    USER = "user"
    ASSISTANT = "assistant"
