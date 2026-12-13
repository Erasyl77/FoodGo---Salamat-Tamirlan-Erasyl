import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, DeclarativeBase
engine = create_engine(os.getenv("DATABASE_URL", "sqlite:///./dev.db"))
SessionLocal = sessionmaker(engine, expire_on_commit=False)
class Base(DeclarativeBase): pass
def get_db():
    with SessionLocal() as db:
        yield db
def row(o):
    return {c.name: getattr(o, c.name) for c in o.__table__.columns}
