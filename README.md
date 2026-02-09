# ECharts LLM API

Node.js REST API для генерації конфігурацій Apache ECharts через локальні LLM моделі (ONNX-оптимізовані моделі з HuggingFace).

## Вимоги

- **Docker** та **Docker Compose** (рекомендовано)
- Або: **Node.js 22+** та **PostgreSQL 16+**

---

## 🐳 Запуск через Docker (рекомендовано)

Це найпростіший спосіб запуску. Вам не потрібно встановлювати Node.js або PostgreSQL локально.

### 1. Запуск

```bash
# Запустіть контейнери (збирає проект та стартує БД)
docker-compose up --build -d

# Перегляньте логи, щоб побачити прогрес завантаження моделі
docker-compose logs -f app
```

> ⚠️ **Важливо:** Перший запуск може тривати **2-5 хвилин**, оскільки завантажується LLM модель (~1.5GB) з HuggingFace.
> Наступні запуски будуть миттєвими, оскільки модель кешується.

### 2. Готовність

Сервер готовий до роботи, коли ви побачите в логах:
```
✅ Server running on http://localhost:3000
API endpoints:...
```

---

## 💻 Локальний запуск (для розробки)

### 1. Запустіть PostgreSQL

```bash
docker-compose up postgres -d
```

### 2. Встановіть залежності

```bash
npm install
```

### 3. Створіть файл .env

```bash
cp .env.example .env
```

Або переконайтесь, що `.env` містить:
```
PORT=3000
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/echarts_api?schema=public
LLM_MODEL=onnx-community/Llama-3.2-3B-Instruct
MAX_TEXT_LENGTH=1024
PROCESSING_TIMEOUT_MS=120000
```

### 4. Згенеруйте Prisma клієнт та виконайте міграцію

```bash
npx prisma generate
npx prisma migrate deploy
```

### 5. Запустіть сервер

```bash
npm run dev
```

---

## Перевірка роботи

### Генерація графіку

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{"text": "Продажі за місяцями:\nСічень: 120\nЛютий: 150\nБерезень: 180"}'
```

---

## 📊 API Endpoints

| Метод | Endpoint | Опис |
|-------|----------|------|
| POST | `/api/analyze` | Аналіз тексту → ECharts конфігурація |
| GET | `/api/requests` | Отримати всі запити (з пагінацією) |

---

## 📝 Приклади curl запитів

Детальні приклади: [docs/curl-examples.md](docs/curl-examples.md)

---

## 🛑 Зупинка

```bash
# Docker
docker-compose down

# Локально
Ctrl+C
```
