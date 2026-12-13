import random, time
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from ..db import get_db, row
from ..models import Order, OrderItem, OrderHistory, Restaurant, Dish, Courier
from ..deps import current_user, role
from ..ws import manager
from .restaurants import km
router = APIRouter(prefix="/api")

class Item(BaseModel): dish_id: int; qty: int = Field(1, ge=1, le=50)
class OIn(BaseModel):
    restaurant_id: int; items: list[Item]; address: str; lat: float; lon: float; comment: str = ""

def view(o, u):
    d = row(o); d["items"] = [row(i) for i in o.items]
    if u.id != o.customer_id: d.pop("code")  # код доставки видит только клиент
    return d
async def push(o, extra=None):
    msg = {"order_id": o.id, "status": o.status, "ready": o.ready, "courier_id": o.courier_id, **(extra or {})}
    await manager.broadcast(("order", o.id), msg)
async def move(o, status, db):
    o.status = status; db.add(OrderHistory(order_id=o.id, status=status)); db.commit(); await push(o)
def can_view(o, u, db):
    r = db.get(Restaurant, o.restaurant_id)
    return u.id in (o.customer_id, o.courier_id, o.offered_to, r.owner_id) or "admin" in u.roles.split(",")
def get_order(oid, u, db):
    o = db.get(Order, oid)
    if not o: raise HTTPException(404)
    if not can_view(o, u, db): raise HTTPException(403)
    return o
def dispatch(o, db):
    """Алгоритм v1: ближайший свободный онлайн-курьер с актуальной геолокацией."""
    rej = set(o.rejected.split(","))
    cands = [c for c in db.scalars(select(Courier).where(Courier.online, ~Courier.busy))
             if str(c.user_id) not in rej and c.lat is not None and time.time() - c.updated < 120]
    best = min(cands, key=lambda c: km(c.lat, c.lon, o.rest_lat, o.rest_lon), default=None)
    o.offered_to = best.user_id if best else None
    db.commit()

@router.post("/orders")
async def create(d: OIn, u=Depends(role("customer")), db=Depends(get_db)):
    r = db.get(Restaurant, d.restaurant_id)
    if not r or not r.is_open: raise HTTPException(400, "restaurant unavailable")
    o = Order(customer_id=u.id, restaurant_id=r.id, address=d.address, lat=d.lat, lon=d.lon, comment=d.comment,
              delivery_fee=r.delivery_fee, rest_lat=r.lat, rest_lon=r.lon, code=f"{random.randint(0, 9999):04d}")
    total = 0
    for i in d.items:
        dish = db.get(Dish, i.dish_id)
        if not dish or dish.restaurant_id != r.id or not dish.available: raise HTTPException(400, "bad dish")
        o.items.append(OrderItem(dish_id=dish.id, qty=i.qty, price=dish.price)); total += dish.price * i.qty
    if total < r.min_order: raise HTTPException(400, "below minimum order")
    o.total = total + r.delivery_fee
    db.add(o); db.commit(); await move(o, "created", db)
    return view(o, u)
@router.get("/orders/history")
def history(u=Depends(current_user), db=Depends(get_db)):
    q = select(Order).where(Order.customer_id == u.id).order_by(Order.id.desc())
    return [view(o, u) for o in db.scalars(q)]
@router.get("/orders/{oid}")
def one(oid: int, u=Depends(current_user), db=Depends(get_db)): return view(get_order(oid, u, db), u)
@router.post("/orders/{oid}/cancel")
async def cancel(oid: int, u=Depends(role("customer")), db=Depends(get_db)):
    o = get_order(oid, u, db)
    if o.customer_id != u.id: raise HTTPException(403)
    if o.status not in ("created", "accepted"): raise HTTPException(400, "cannot cancel now")
    o.offered_to = None; await move(o, "cancelled", db); return view(o, u)

# ---- ресторан ----
def rest_order(oid, u, db):
    o = db.get(Order, oid)
    if not o: raise HTTPException(404)
    if db.get(Restaurant, o.restaurant_id).owner_id != u.id: raise HTTPException(403)
    return o
@router.get("/restaurant/orders")
def rest_orders(u=Depends(role("restaurant")), db=Depends(get_db)):
    ids = [r.id for r in db.scalars(select(Restaurant).where(Restaurant.owner_id == u.id))]
    return [view(o, u) for o in db.scalars(select(Order).where(Order.restaurant_id.in_(ids)).order_by(Order.id.desc()))]
@router.post("/restaurant/orders/{oid}/accept")
async def accept(oid: int, u=Depends(role("restaurant")), db=Depends(get_db)):
    o = rest_order(oid, u, db)
    if o.status != "created": raise HTTPException(400, "bad status")
    await move(o, "accepted", db); dispatch(o, db); return view(o, u)
@router.post("/restaurant/orders/{oid}/reject")
async def reject(oid: int, body: dict | None = None, u=Depends(role("restaurant")), db=Depends(get_db)):
    o = rest_order(oid, u, db)
    if o.status != "created": raise HTTPException(400, "bad status")
    await move(o, "rejected", db); return view(o, u)
@router.post("/restaurant/orders/{oid}/ready")
async def ready(oid: int, u=Depends(role("restaurant")), db=Depends(get_db)):
    o = rest_order(oid, u, db)
    if o.status not in ("accepted", "courier_assigned"): raise HTTPException(400, "bad status")
    o.ready = True; db.commit(); await push(o); return view(o, u)
