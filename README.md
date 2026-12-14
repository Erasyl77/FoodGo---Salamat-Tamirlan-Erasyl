# FoodGo — доставка еды и такси

Сайт: https://ktastudy.kz
Команда: Саламат, Тамирлан, Ерасыл (Astana International University)
Предмет: «Облачные технологии»

## Возможности
- Заказ еды и такси в одном приложении
- Роли: клиент, ресторан, курьер, водитель, администратор
- Диспетчеризация: оффер ближайшему исполнителю, 25 секунд на ответ
- Статусы, чат и трекинг в реальном времени (WebSocket)
- Звонки между клиентом и курьером (WebRTC, coturn)
- Face ID для курьеров, проверка упаковки и автомобиля по фото

## Стек
| Часть | Технологии |
|---|---|
| Веб | Next.js 14, React 18, Tailwind CSS, Leaflet |
| Мобильное приложение | Flutter 3 (Android) |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2 |
| База данных | SQLite в режиме WAL, ежедневные копии |
| ИИ | dlib, Claude Vision |
| Инфраструктура | Ubuntu, Docker Compose, Caddy (HTTPS), Cloudflare DNS |

## Архитектура
```mermaid
flowchart LR
  U[Веб и Android] --> C[Caddy, HTTPS]
  C --> W[Next.js]
  C --> A[FastAPI и WebSocket]
  A --> D[(База данных)]
  A --> V[Claude Vision API]
  U -. звонки .-> T[coturn]
```

## Запуск
```bash
docker compose up --build
```

## Безопасность
Пароли Argon2, JWT, только HTTPS, закрытое хранение фото с временными ссылками.

## Планы
Kubernetes, PostgreSQL с репликацией, Redis Pub/Sub, мониторинг, автодеплой (CD).
