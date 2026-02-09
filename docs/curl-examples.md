# curl Examples for ECharts LLM API

## Health Check

```bash
curl http://localhost:3000/health
```

**Response:**
```json
{
  "status": "ok",
  "llmReady": true,
  "timestamp": "2024-01-15T10:30:00.000Z"
}
```

---

## Analyze Text (Generate ECharts Config)

### Bar Chart Example

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Продажі за місяцями:\nСічень: 120\nЛютий: 150\nБерезень: 180\nКвітень: 210"
  }'
```

### Pie Chart Example

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Розподіл бюджету компанії:\nМаркетинг: 40%\nРозробка: 35%\nПідтримка: 15%\nАдміністрація: 10%"
  }'
```

### Line Chart Example (Trend Data)

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Температура протягом тижня:\nПонеділок: 15°C\nВівторок: 17°C\nСереда: 14°C\nЧетвер: 16°C\nП'ятниця: 18°C"
  }'
```

### Funnel Chart Example

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Воронка продажів:\nВідвідувачі: 1000\nЛіди: 300\nПереговори: 100\nУгоди: 30"
  }'
```

### Grouped Bar Chart Example

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Порівняння продажів за регіонами:\nКиїв - Q1: 100, Q2: 150\nЛьвів - Q1: 80, Q2: 120\nОдеса - Q1: 60, Q2: 90"
  }'
```

---

## Get All Requests

### Basic Request

```bash
curl http://localhost:3000/api/requests
```

### With Pagination

```bash
curl "http://localhost:3000/api/requests?page=1&limit=20"
```

### Filter by Chart Type

```bash
curl "http://localhost:3000/api/requests?chartType=bar"
```

### Filter by Success Status

```bash
curl "http://localhost:3000/api/requests?success=true"
```

### Filter by Date Range

```bash
curl "http://localhost:3000/api/requests?fromDate=2024-01-01&toDate=2024-12-31"
```

### Combined Filters

```bash
curl "http://localhost:3000/api/requests?chartType=pie&success=true&page=1&limit=10"
```

---

## Get Request by ID

```bash
curl http://localhost:3000/api/requests/1
```

---

## Error Handling Examples

### Missing Text Field

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{}'
```

**Response (400):**
```json
{
  "success": false,
  "error": "Помилка валідації",
  "details": "Поле \"text\" є обов'язковим"
}
```

### Text Too Long

```bash
# Generate text longer than 1024 characters
curl -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d "{\"text\": \"$(printf 'a%.0s' {1..1025})\"}"
```

**Response (400):**
```json
{
  "success": false,
  "error": "Помилка валідації",
  "details": "Максимальна довжина тексту: 1024 символів"
}
```

---

## Using Response in ECharts Playground

1. Copy the `echartsConfig` from the response
2. Go to [ECharts Playground](https://stackblitz.com/edit/echart-playground)
3. Replace the `option` object with your config
4. See the visualization!
