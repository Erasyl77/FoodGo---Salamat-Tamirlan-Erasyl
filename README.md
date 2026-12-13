# FoodGo backend (этапы 1–2 + ядро 3–8)
    docker compose up --build   # API: http://localhost:8000/docs
Админ: зарегистрируйтесь с телефоном из ADMIN_PHONE, затем POST /api/admin/users/{id}/roles {"role":"restaurant"}.
WebSocket: ws://localhost:8000/ws/orders/{id}?token=JWT — статусы и координаты курьера.
Флоу: register → restaurant создаёт ресторан/блюда → client POST /api/orders → restaurant accept → courier online+location → offers → accept → ready → picked-up → delivered (код из заказа клиента).

Web: http://localhost:3000 (Next.js, все три роли). Dev: cd web && npm i && npm run dev
