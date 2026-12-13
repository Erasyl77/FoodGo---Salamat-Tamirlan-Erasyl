from fastapi import Depends, HTTPException
from fastapi.security import HTTPBearer
from .db import get_db
from .models import User
from .security import decode
bearer = HTTPBearer()
def current_user(cred=Depends(bearer), db=Depends(get_db)):
    uid = decode(cred.credentials)
    u = db.get(User, uid) if uid else None
    if not u or u.blocked: raise HTTPException(401, "unauthorized")
    return u
def role(name):
    def dep(u=Depends(current_user)):
        if name not in u.roles.split(","): raise HTTPException(403, "forbidden")
        return u
    return dep
