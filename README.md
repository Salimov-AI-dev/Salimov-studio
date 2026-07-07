# Salimov Studio

**Salimov Studio** — веб-агрегатор нейросетей (аналог Cherry Studio). Приложение позволяет управлять API-ключами Hugging Face, добавлять модели по их ID и общаться с ними через удобный веб-интерфейс с потоковой передачей ответов.

## Возможности (MVP)

- **API Keys** — добавление и удаление токенов Hugging Face
- **Models** — регистрация моделей по Hugging Face Model ID (например, `meta-llama/Llama-3-8B-Instruct`)
- **Chat** — диалог с выбранной моделью, стриминг токенов в реальном времени (SSE)
- **History** — сохранение чатов и сообщений в PostgreSQL
- **Themes** — тёмная и светлая тема (будет реализована на фронтенде)

## Технологический стек

| Слой | Технологии |
|------|------------|
| Backend | Python 3.11+, FastAPI, SQLAlchemy (async), Pydantic |
| Frontend | React (Vite), TypeScript, Tailwind CSS, shadcn/ui |
| База данных | PostgreSQL 16 |
| ИИ | `huggingface_hub` (`AsyncInferenceClient`) |
| Инфраструктура | Docker, Docker Compose, Nginx |

## Быстрый старт (Docker Compose)

### 1. Клонирование и настройка окружения

```bash
git clone <repository-url>
cd salimov-studio
cp .env.example .env
```

При необходимости отредактируйте `.env` — пароли БД и CORS origins.

### 2. Запуск

```bash
docker-compose up -d --build
```

Сервисы:

| Сервис | URL | Описание |
|--------|-----|----------|
| Frontend | http://localhost:3000 | Веб-интерфейс |
| Backend API | http://localhost:8000 | REST API |
| Swagger UI | http://localhost:8000/docs | Документация API |
| PostgreSQL | localhost:5432 | База данных |

### 3. Проверка

```bash
curl http://localhost:8000/health
# {"status":"ok"}
```

## Первичная настройка

### Получение Hugging Face токена

1. Зарегистрируйтесь на [huggingface.co](https://huggingface.co)
2. Перейдите в [Settings → Access Tokens](https://huggingface.co/settings/tokens)
3. Создайте токен с правами **Read** (для Inference API достаточно read-доступа)
4. Добавьте токен через API:

```bash
curl -X POST http://localhost:8000/api/api-keys \
  -H "Content-Type: application/json" \
  -d '{"provider": "huggingface", "key_value": "hf_xxxxxxxx"}'
```

### Добавление первой модели

```bash
curl -X POST http://localhost:8000/api/models \
  -H "Content-Type: application/json" \
  -d '{
    "hf_model_id": "meta-llama/Llama-3-8B-Instruct",
    "display_name": "Llama 3 8B Instruct"
  }'
```

> **Примечание:** для некоторых моделей на Hugging Face может потребоваться принять лицензию на странице модели.

### Создание чата и отправка сообщения

```bash
# Создать чат
curl -X POST http://localhost:8000/api/chats \
  -H "Content-Type: application/json" \
  -d '{"model_id": 1, "title": "Мой первый чат"}'

# Отправить сообщение (SSE-стриминг)
curl -N -X POST http://localhost:8000/api/chats/1/messages \
  -H "Content-Type: application/json" \
  -d '{"content": "Привет! Расскажи о себе."}'
```

## Структура проекта

```
salimov-studio/
├── backend/
│   ├── app/
│   │   ├── main.py              # Точка входа FastAPI
│   │   ├── config.py            # Настройки из .env
│   │   ├── database.py          # Async SQLAlchemy
│   │   ├── models/              # ORM-модели
│   │   ├── schemas/             # Pydantic-схемы
│   │   ├── routers/             # API-роутеры
│   │   └── services/            # Hugging Face Inference
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── public/                  # Статика (placeholder)
│   └── Dockerfile
├── docker/
│   └── nginx.conf               # Reverse proxy для API
├── docker-compose.yml
├── .env.example
└── README.md
```

## API Endpoints

### API Keys
- `GET /api/api-keys` — список ключей (маскированных)
- `POST /api/api-keys` — добавить ключ
- `DELETE /api/api-keys/{id}` — удалить ключ

### Models
- `GET /api/models` — список моделей
- `POST /api/models` — добавить модель
- `PATCH /api/models/{id}` — обновить модель
- `DELETE /api/models/{id}` — удалить модель

### Chats
- `GET /api/chats` — список чатов
- `POST /api/chats` — создать чат
- `GET /api/chats/{id}` — получить чат
- `PATCH /api/chats/{id}` — переименовать чат
- `DELETE /api/chats/{id}` — удалить чат
- `GET /api/chats/{id}/messages` — история сообщений
- `POST /api/chats/{id}/messages` — отправить сообщение (SSE-стриминг)

### Формат SSE-стрима

```
data: {"type": "user_message", "message": {...}}

data: {"type": "token", "content": "Привет"}

data: {"type": "assistant_message", "message": {...}}

data: [DONE]
```

## Локальная разработка (без Docker)

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate  # Windows: .venv\Scripts\activate
pip install -r requirements.txt

# Запустите PostgreSQL локально и укажите DATABASE_URL в .env
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Приложение будет доступно на http://localhost:5173 (API проксируется на backend).

## Переменные окружения

| Переменная | Описание | По умолчанию |
|------------|----------|--------------|
| `POSTGRES_USER` | Пользователь PostgreSQL | `salimov` |
| `POSTGRES_PASSWORD` | Пароль PostgreSQL | `salimov_secret` |
| `POSTGRES_DB` | Имя базы данных | `salimov_studio` |
| `DATABASE_URL` | Async URL для SQLAlchemy | см. `.env.example` |
| `CORS_ORIGINS` | Разрешённые origins (через запятую) | `http://localhost:3000` |

## Лицензия

MIT
