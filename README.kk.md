# FoodGo — тамақ жеткізу және такси

Сайт: https://ktastudy.kz
Команда: Саламат, Тамирлан, Ерасыл (Astana International University)
Пән: «Бұлттық технологиялар»


## Мүмкіндіктер
- Тамақ пен таксиге бір қосымшада тапсырыс беру
- Рөлдер: клиент, мейрамхана, курьер, жүргізуші, әкімші
- Диспетчерлендіру: ең жақын орындаушыға оффер, жауап беруге 25 секунд
- Статустар, чат және нақты уақыттағы бақылау (WebSocket)
- Клиент пен курьер арасындағы қоңыраулар (WebRTC, coturn)
- Курьерлерге арналған Face ID, қаптама мен автомобильді фото бойынша тексеру

## Стек
| Бөлім | Технологиялар |
|---|---|
| Веб | Next.js 14, React 18, Tailwind CSS, Leaflet |
| Мобильді қосымша | Flutter 3 (Android) |
| Backend | Python 3.12, FastAPI, SQLAlchemy 2 |
| Дерекқор | PostgreSQL: primary және реплика |
| Оқиғалармен алмасу | WebSocket, Redis Pub/Sub |
| ЖИ | dlib (Face ID), Claude Vision |
| Инфрақұрылым | Ubuntu, Docker, Kubernetes, Caddy, Cloudflare DNS |
| CI/CD және мониторинг | Автоматты жинау және деплой, Prometheus, Grafana |

## Архитектура
```mermaid
flowchart LR
  U[Веб және Android] --> C[Caddy, HTTPS]
  C --> W[Next.js]
  C --> A[FastAPI, бірнеше реплика]
  A --> P[(PostgreSQL primary)]
  P --> R[(Реплика)]
  A <--> Q[Redis Pub/Sub]
  A --> V[Claude Vision API]
  U -. қоңыраулар .-> T[coturn]
```

## Бұлттық бөлік
- **Docker:** backend және web бөлек образдарға жиналады.
- **Kubernetes:** контейнерлерді басқарады және құлағандарын қайта іске қосады.
- **CI/CD:** жаңа нұсқа тексеріледі, жиналады және серверде орналастырылады.
- **Деректер:** PostgreSQL репликациясы және күнделікті резервтік көшірмелер.
- **Масштабтау:** backend репликалары оқиғалармен Redis арқылы алмасады.
- **Мониторинг:** Prometheus және Grafana.

## Жергілікті іске қосу
```bash
docker compose up --build
```
- Веб: http://localhost:3000
- API құжаттамасы: http://localhost:8000/docs

## Қауіпсіздік
Argon2 парольдері, JWT, тек HTTPS, фотолардың жабық сақталуы және уақытша сілтемелер.
