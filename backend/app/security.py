import os, time, jwt
from argon2 import PasswordHasher
ph = PasswordHasher()
SECRET = os.getenv("SECRET_KEY", "change-me")
def hash_pw(p): return ph.hash(p)
def verify_pw(h, p):
    try: return ph.verify(h, p)
    except Exception: return False
def make_token(uid): return jwt.encode({"sub": str(uid), "exp": int(time.time()) + 43200}, SECRET, "HS256")
def decode(t):
    try: return int(jwt.decode(t, SECRET, ["HS256"])["sub"])
    except Exception: return None
