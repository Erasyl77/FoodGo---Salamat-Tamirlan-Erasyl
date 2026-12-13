import time
from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column as col, relationship
from .db import Base

class User(Base):
    __tablename__ = "users"
    id: Mapped[int] = col(primary_key=True)
    phone: Mapped[str] = col(String(20), unique=True)
    name: Mapped[str] = col(default="")
    password_hash: Mapped[str]
    roles: Mapped[str] = col(default="customer")  # csv: customer,courier,restaurant,admin
    blocked: Mapped[bool] = col(default=False)

class Restaurant(Base):
    __tablename__ = "restaurants"
    id: Mapped[int] = col(primary_key=True)
    owner_id: Mapped[int] = col(ForeignKey("users.id"))
    name: Mapped[str]
    address: Mapped[str] = col(default="")
    lat: Mapped[float]
    lon: Mapped[float]
    min_order: Mapped[float] = col(default=0)
    delivery_fee: Mapped[float] = col(default=0)
    is_open: Mapped[bool] = col(default=True)

class Dish(Base):
    __tablename__ = "dishes"
    id: Mapped[int] = col(primary_key=True)
    restaurant_id: Mapped[int] = col(ForeignKey("restaurants.id"))
    name: Mapped[str]
    description: Mapped[str] = col(default="")
    price: Mapped[float]
    available: Mapped[bool] = col(default=True)

class Courier(Base):
    __tablename__ = "couriers"
    user_id: Mapped[int] = col(ForeignKey("users.id"), primary_key=True)
    online: Mapped[bool] = col(default=False)
    busy: Mapped[bool] = col(default=False)
    lat: Mapped[float | None] = col(default=None)
    lon: Mapped[float | None] = col(default=None)
    updated: Mapped[float] = col(default=0)

class Order(Base):
    __tablename__ = "orders"
    id: Mapped[int] = col(primary_key=True)
    customer_id: Mapped[int] = col(ForeignKey("users.id"))
    restaurant_id: Mapped[int] = col(ForeignKey("restaurants.id"))
    courier_id: Mapped[int | None] = col(default=None)
    offered_to: Mapped[int | None] = col(default=None)
    rejected: Mapped[str] = col(default="")
    status: Mapped[str] = col(default="created")
    ready: Mapped[bool] = col(default=False)
    total: Mapped[float] = col(default=0)
    delivery_fee: Mapped[float] = col(default=0)
    address: Mapped[str] = col(default="")
    comment: Mapped[str] = col(default="")
    lat: Mapped[float]
    lon: Mapped[float]
    rest_lat: Mapped[float]
    rest_lon: Mapped[float]
    code: Mapped[str] = col(default="0000")
    created_at: Mapped[float] = col(default=time.time)
    items: Mapped[list["OrderItem"]] = relationship(lazy="selectin")

class OrderItem(Base):
    __tablename__ = "order_items"
    id: Mapped[int] = col(primary_key=True)
    order_id: Mapped[int] = col(ForeignKey("orders.id"))
    dish_id: Mapped[int]
    qty: Mapped[int]
    price: Mapped[float]

class OrderHistory(Base):
    __tablename__ = "order_status_history"
    id: Mapped[int] = col(primary_key=True)
    order_id: Mapped[int] = col(ForeignKey("orders.id"))
    status: Mapped[str]
    at: Mapped[float] = col(default=time.time)
