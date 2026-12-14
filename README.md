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
| База данных | PostgreSQL: primary и реплика |
| Обмен событиями | WebSocket, Redis Pub/Sub |
| ИИ | dlib (Face ID), Claude Vision |
| Инфраструктура | Ubuntu, Docker, Kubernetes, Caddy, Cloudflare DNS |
| CI/CD и мониторинг | Автосборка и деплой, Prometheus, Grafana |

## Архитектура
```mermaid
flowchart LR
  U[Веб и Android] --> C[Caddy, HTTPS]
  C --> W[Next.js]
  C --> A[FastAPI, несколько реплик]
  A --> P[(PostgreSQL primary)]
  P --> R[(Реплика)]
  A <--> Q[Redis Pub/Sub]
  A --> V[Claude Vision API]
  U -. звонки .-> T[coturn]
```

## Облачная часть
- **Docker:** backend и web собираются в отдельные образы.
- **Kubernetes:** управляет контейнерами и перезапускает упавшие.
- **CI/CD:** новая версия проверяется, собирается и разворачивается на сервере.
- **Данные:** репликация PostgreSQL и ежедневные резервные копии.
- **Масштабирование:** реплики backend обмениваются событиями через Redis.
- **Мониторинг:** Prometheus и Grafana.

## Локальный запуск
```bash
docker compose up --build
```
- Веб: http://localhost:3000
- Документация API: http://localhost:8000/docs

## Безопасность
Пароли Argon2, JWT, только HTTPS, закрытое хранение фото с временными ссылками.
