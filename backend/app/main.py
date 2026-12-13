from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from .db import Base, engine, SessionLocal
from .models import Order
from .routers import auth, restaurants, orders, courier
from .security import decode
from .ws import manager
from .deps import User
from fastapi.middleware.cors import CORSMiddleware
app = FastAPI(title="FoodGo API")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])
@app.on_event("startup")
def init(): Base.metadata.create_all(engine)
for m in (auth, restaurants, orders, courier): app.include_router(m.router)
@app.websocket("/ws/orders/{oid}")
async def ws_order(ws: WebSocket, oid: int):
    uid = decode(ws.query_params.get("token", ""))
    with SessionLocal() as db:
        o, u = db.get(Order, oid), (db.get(User, uid) if uid else None)
        if not (o and u and orders.can_view(o, u, db)):
            await ws.close(code=4403); return
    key = ("order", oid)
    await manager.connect(key, ws)
    try:
        while True: await ws.receive_text()
    except WebSocketDisconnect: manager.disconnect(key, ws)
