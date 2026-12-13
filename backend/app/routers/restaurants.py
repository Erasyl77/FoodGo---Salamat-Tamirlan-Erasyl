import math
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from ..db import get_db, row
from ..models import Restaurant, Dish
from ..deps import role
router = APIRouter(prefix="/api")
class RIn(BaseModel): name: str; address: str = ""; lat: float; lon: float; min_order: float = 0; delivery_fee: float = 0
class DIn(BaseModel): name: str; price: float; description: str = ""; available: bool = True
def km(a, b, c, d):
    p = math.pi / 180
    x = math.sin((c - a) * p / 2) ** 2 + math.cos(a * p) * math.cos(c * p) * math.sin((d - b) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(x))
def own_rest(rid, u, db):
    r = db.get(Restaurant, rid)
    if not r: raise HTTPException(404)
    if r.owner_id != u.id: raise HTTPException(403)
    return r
@router.get("/restaurants")
def list_(lat: float | None = None, lon: float | None = None, db=Depends(get_db)):
    out = []
    for r in db.scalars(select(Restaurant).where(Restaurant.is_open)):
        d = row(r)
        if lat is not None and lon is not None: d["distance_km"] = round(km(lat, lon, r.lat, r.lon), 2)
        out.append(d)
    return sorted(out, key=lambda x: x.get("distance_km", 0))
@router.get("/restaurants/{rid}")
def get(rid: int, db=Depends(get_db)):
    r = db.get(Restaurant, rid)
    if not r: raise HTTPException(404)
    return row(r)
@router.get("/restaurants/{rid}/menu")
def menu(rid: int, db=Depends(get_db)):
    return [row(d) for d in db.scalars(select(Dish).where(Dish.restaurant_id == rid))]
@router.post("/restaurants")
def create(d: RIn, u=Depends(role("restaurant")), db=Depends(get_db)):
    r = Restaurant(owner_id=u.id, **d.model_dump()); db.add(r); db.commit(); return row(r)
@router.patch("/restaurants/{rid}")
def patch(rid: int, body: dict, u=Depends(role("restaurant")), db=Depends(get_db)):
    r = own_rest(rid, u, db)
    for k in ("name", "address", "lat", "lon", "min_order", "delivery_fee", "is_open"):
        if k in body: setattr(r, k, body[k])
    db.commit(); return row(r)
@router.post("/restaurants/{rid}/dishes")
def add_dish(rid: int, d: DIn, u=Depends(role("restaurant")), db=Depends(get_db)):
    own_rest(rid, u, db)
    x = Dish(restaurant_id=rid, **d.model_dump()); db.add(x); db.commit(); return row(x)
def own_dish(did, u, db):
    x = db.get(Dish, did)
    if not x: raise HTTPException(404)
    own_rest(x.restaurant_id, u, db); return x
@router.patch("/dishes/{did}")
def patch_dish(did: int, body: dict, u=Depends(role("restaurant")), db=Depends(get_db)):
    x = own_dish(did, u, db)
    for k in ("name", "description", "price", "available"):
        if k in body: setattr(x, k, body[k])
    db.commit(); return row(x)
@router.delete("/dishes/{did}")
def del_dish(did: int, u=Depends(role("restaurant")), db=Depends(get_db)):
    db.delete(own_dish(did, u, db)); db.commit(); return {"ok": True}

@router.get("/restaurant/me")
def my_rest(u=Depends(role("restaurant")), db=Depends(get_db)):
    r = db.scalar(select(Restaurant).where(Restaurant.owner_id == u.id))
    return row(r) if r else None
