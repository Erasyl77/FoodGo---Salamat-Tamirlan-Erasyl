import os
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from ..db import get_db
from ..models import User, Courier
from ..security import hash_pw, verify_pw, make_token
from ..deps import current_user, role
router = APIRouter(prefix="/api")
class Reg(BaseModel): phone: str; password: str; name: str = ""; role: str = "customer"
class Login(BaseModel): phone: str; password: str
@router.post("/auth/register")
def register(d: Reg, db=Depends(get_db)):
    if d.role not in ("customer", "courier"): raise HTTPException(400, "role must be customer or courier")
    if db.scalar(select(User).where(User.phone == d.phone)): raise HTTPException(409, "phone exists")
    roles = {d.role}
    if d.phone == os.getenv("ADMIN_PHONE"): roles.add("admin")
    u = User(phone=d.phone, name=d.name, password_hash=hash_pw(d.password), roles=",".join(roles))
    db.add(u); db.flush()
    if d.role == "courier": db.add(Courier(user_id=u.id))
    db.commit()
    return {"access_token": make_token(u.id), "roles": u.roles}
@router.post("/auth/login")
def login(d: Login, db=Depends(get_db)):
    u = db.scalar(select(User).where(User.phone == d.phone))
    if not u or not verify_pw(u.password_hash, d.password): raise HTTPException(401, "bad credentials")
    return {"access_token": make_token(u.id), "roles": u.roles}
@router.get("/me")
def me(u=Depends(current_user)): return {"id": u.id, "phone": u.phone, "name": u.name, "roles": u.roles}
@router.post("/admin/users/{uid}/roles")
def grant(uid: int, body: dict, _=Depends(role("admin")), db=Depends(get_db)):
    u = db.get(User, uid)
    if not u: raise HTTPException(404)
    r = body.get("role")
    if r not in ("restaurant", "admin"): raise HTTPException(400)
    u.roles = ",".join(set(u.roles.split(",")) | {r}); db.commit()
    return {"roles": u.roles}
@router.post("/admin/users/{uid}/block")
def block(uid: int, _=Depends(role("admin")), db=Depends(get_db)):
    u = db.get(User, uid)
    if not u: raise HTTPException(404)
    u.blocked = True; db.commit(); return {"ok": True}
