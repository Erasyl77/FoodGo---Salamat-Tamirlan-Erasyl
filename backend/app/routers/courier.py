import time
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from ..db import get_db
from ..models import Order, Courier
from ..deps import role
from .orders import dispatch, move, push, view
from .restaurants import km
router = APIRouter(prefix="/api/courier")
class Loc(BaseModel): lat: float; lon: float
def me(u, db): return db.get(Courier, u.id)
@router.post("/online")
def online(u=Depends(role("courier")), db=Depends(get_db)):
    c = me(u, db); c.online = True; db.commit(); return {"online": True}
@router.post("/offline")
def offline(u=Depends(role("courier")), db=Depends(get_db)):
    c = me(u, db)
    if c.busy: raise HTTPException(400, "active delivery")
    c.online = False; db.commit(); return {"online": False}
@router.post("/location")
async def location(l: Loc, u=Depends(role("courier")), db=Depends(get_db)):
    c = me(u, db)
    if not c.online and not c.busy: raise HTTPException(400, "go online first")
    c.lat, c.lon, c.updated = l.lat, l.lon, time.time(); db.commit()
    for o in db.scalars(select(Order).where(Order.courier_id == u.id, Order.status.in_(["courier_assigned", "picked_up"]))):
        await push(o, {"courier_location": [l.lat, l.lon]})
    return {"ok": True}
@router.get("/offers")
def offers(u=Depends(role("courier")), db=Depends(get_db)):
    c = me(u, db); out = []
    for o in db.scalars(select(Order).where(Order.offered_to == u.id, Order.status == "accepted")):
        d = view(o, u)
        d["km_to_restaurant"] = round(km(c.lat, c.lon, o.rest_lat, o.rest_lon), 2) if c.lat else None
        d["km_delivery"] = round(km(o.rest_lat, o.rest_lon, o.lat, o.lon), 2); out.append(d)
    return out
def mine(oid, u, db, offered=False):
    o = db.get(Order, oid)
    if not o or (o.offered_to if offered else o.courier_id) != u.id: raise HTTPException(403)
    return o
@router.post("/orders/{oid}/accept")
async def accept(oid: int, u=Depends(role("courier")), db=Depends(get_db)):
    o = mine(oid, u, db, offered=True)
    if o.status != "accepted": raise HTTPException(400, "bad status")
    o.courier_id, o.offered_to = u.id, None; me(u, db).busy = True
    await move(o, "courier_assigned", db); return view(o, u)
@router.post("/orders/{oid}/reject")
def reject(oid: int, u=Depends(role("courier")), db=Depends(get_db)):
    o = mine(oid, u, db, offered=True)
    o.rejected = f"{o.rejected},{u.id}"; dispatch(o, db); return {"ok": True}
@router.post("/orders/{oid}/picked-up")
async def picked(oid: int, u=Depends(role("courier")), db=Depends(get_db)):
    o = mine(oid, u, db)
    if o.status != "courier_assigned" or not o.ready: raise HTTPException(400, "order not ready")
    await move(o, "picked_up", db); return view(o, u)
@router.post("/orders/{oid}/delivered")
async def delivered(oid: int, body: dict, u=Depends(role("courier")), db=Depends(get_db)):
    o = mine(oid, u, db)
    if o.status != "picked_up": raise HTTPException(400, "bad status")
    if body.get("code") != o.code: raise HTTPException(400, "wrong code")
    me(u, db).busy = False
    await move(o, "delivered", db); return view(o, u)

@router.get("/active")
def active(u=Depends(role("courier")), db=Depends(get_db)):
    q = select(Order).where(Order.courier_id == u.id, Order.status.in_(["courier_assigned", "picked_up"]))
    return [view(o, u) for o in db.scalars(q)]
