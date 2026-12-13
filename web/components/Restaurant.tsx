"use client";
import { useEffect, useState } from "react";
import { api, getPos, ST } from "@/lib/api";
export default function Restaurant() {
  const [r, setR] = useState<any>(undefined), [orders, setOrders] = useState<any[]>([]), [menu, setMenu] = useState<any[]>([]), [err, setErr] = useState("");
  const [f, setF] = useState({ name: "", address: "", min_order: "0", delivery_fee: "0" }), [d, setD] = useState({ name: "", price: "", description: "" });
  const loadMenu = (id: number) => api(`/api/restaurants/${id}/menu`).then(setMenu);
  useEffect(() => { api("/api/restaurant/me").then(x => { setR(x); if (x) loadMenu(x.id); }); }, []);
  useEffect(() => { if (!r) return; const load = () => api("/api/restaurant/orders").then(setOrders).catch(() => {}); load(); const t = setInterval(load, 3000); return () => clearInterval(t); }, [r]);
  const run = async (fn: () => Promise<any>) => { try { setErr(""); await fn(); } catch (e: any) { setErr(e.message); } };
  const act = (id: number, a: string) => run(async () => { await api(`/api/restaurant/orders/${id}/${a}`, "POST"); setOrders(await api("/api/restaurant/orders")); });
  if (r === undefined) return <div className="card animate-pulse h-20" />;
  if (r === null) return <div className="card"><h2 className="font-bold">Создайте ресторан</h2>
    <input className="inp" placeholder="Название" value={f.name} onChange={e => setF({ ...f, name: e.target.value })} />
    <input className="inp" placeholder="Адрес" value={f.address} onChange={e => setF({ ...f, address: e.target.value })} />
    <input className="inp" placeholder="Мин. заказ" value={f.min_order} onChange={e => setF({ ...f, min_order: e.target.value })} />
    <input className="inp" placeholder="Стоимость доставки" value={f.delivery_fee} onChange={e => setF({ ...f, delivery_fee: e.target.value })} />
    {err && <p className="text-red-600 text-sm">{err}</p>}
    <button className="btn" onClick={() => run(async () => { const p = await getPos(); setR(await api("/api/restaurants", "POST", { ...f, min_order: +f.min_order, delivery_fee: +f.delivery_fee, lat: p[0], lon: p[1] })); })}>Создать (координаты — ваша геопозиция)</button>
    <p className="text-xs text-neutral-500">Доступно после выдачи роли restaurant администратором.</p></div>;
  const items = (o: any) => o.items.map((i: any) => `${i.qty}×#${i.dish_id}`).join(", ");
  return <div className="space-y-3">
    <h2 className="text-xl font-bold">{r.name}</h2>{err && <p className="text-red-600 text-sm">{err}</p>}
    <p className="text-sm text-neutral-500">Сегодня: {orders.length} заказов · выручка {orders.filter(o => o.status === "delivered").reduce((s, o) => s + o.total, 0)} ₸</p>
    {orders.length === 0 && <p className="card text-neutral-500">Заказов пока нет</p>}
    {orders.map(o => <div key={o.id} className="card"><p className="font-medium">Заказ #{o.id} · {o.total} ₸</p><p className="text-sm">{items(o)}</p><p className="text-sm text-neutral-500">{o.address} · {ST[o.status]}{o.ready ? " · готов" : ""}</p>
      <div className="flex gap-2">
        {o.status === "created" && <><button className="btn" onClick={() => act(o.id, "accept")}>Принять</button><button className="btn2" onClick={() => confirm("Отклонить заказ?") && act(o.id, "reject")}>Отклонить</button></>}
        {["accepted", "courier_assigned"].includes(o.status) && !o.ready && <button className="btn" onClick={() => act(o.id, "ready")}>Готов</button>}
      </div></div>)}
    <h3 className="font-semibold pt-2">Меню</h3>
    {menu.map(m => <div key={m.id} className="card flex justify-between items-center"><span>{m.name} · {m.price} ₸</span>
      <span className="flex gap-2"><button className="btn2" onClick={() => run(async () => { await api(`/api/dishes/${m.id}`, "PATCH", { available: !m.available }); loadMenu(r.id); })}>{m.available ? "Скрыть" : "Показать"}</button>
        <button className="btn2" onClick={() => confirm("Удалить блюдо?") && run(async () => { await api(`/api/dishes/${m.id}`, "DELETE"); loadMenu(r.id); })}>✕</button></span></div>)}
    <div className="card"><input className="inp" placeholder="Название блюда" value={d.name} onChange={e => setD({ ...d, name: e.target.value })} />
      <input className="inp" placeholder="Описание" value={d.description} onChange={e => setD({ ...d, description: e.target.value })} />
      <input className="inp" placeholder="Цена" value={d.price} onChange={e => setD({ ...d, price: e.target.value })} />
      <button className="btn" disabled={!d.name || !d.price} onClick={() => run(async () => { await api(`/api/restaurants/${r.id}/dishes`, "POST", { ...d, price: +d.price }); setD({ name: "", price: "", description: "" }); loadMenu(r.id); })}>Добавить блюдо</button></div>
  </div>;
}
