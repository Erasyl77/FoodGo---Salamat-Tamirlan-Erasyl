"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { api, ST, DEF, getPos, wsUrl, P } from "@/lib/api";
const MapView = dynamic(() => import("./MapView"), { ssr: false });

function Track({ id, onBack }: { id: number; onBack: () => void }) {
  const [o, setO] = useState<any>(null), [c, setC] = useState<P | null>(null), [eta, setEta] = useState("");
  useEffect(() => {
    api(`/api/orders/${id}`).then(setO);
    const ws = new WebSocket(wsUrl(`/ws/orders/${id}?token=${localStorage.getItem("t")}`));
    ws.onmessage = e => { const m = JSON.parse(e.data); setO((p: any) => ({ ...p, ...m })); if (m.courier_location) setC(m.courier_location); };
    return () => ws.close();
  }, [id]);
  if (!o) return <p>Загрузка…</p>;
  const mk = [{ pos: [o.rest_lat, o.rest_lon] as P, label: "Ресторан" }, { pos: [o.lat, o.lon] as P, label: "Вы" }, ...(c ? [{ pos: c, label: "Курьер" }] : [])];
  return <div className="space-y-3">
    <button className="btn2" onClick={onBack}>← Назад</button>
    <div className="card"><p className="text-lg font-semibold">{ST[o.status]}</p>
      {o.ready && o.status !== "delivered" && <p className="text-sm">Заказ готов</p>}
      {o.status === "picked_up" && <p>Код для курьера: <b className="text-xl">{o.code}</b></p>}
      {eta && <p className="text-sm text-neutral-500">До вас: {eta}</p>}
      <p className="text-sm">Итого: {o.total} ₸</p></div>
    <MapView center={[o.lat, o.lon]} markers={mk} route={["picked_up,courier_assigned".includes(o.status) ? (c ?? [o.rest_lat, o.rest_lon]) : [o.rest_lat, o.rest_lon], [o.lat, o.lon]]} onEta={setEta} />
  </div>;
}

export default function Customer() {
  const [pos, setPos] = useState<P>(DEF), [rs, setRs] = useState<any[]>([]), [q, setQ] = useState(""), [rest, setRest] = useState<any>(null);
  const [menu, setMenu] = useState<any[]>([]), [cart, setCart] = useState<Record<number, number>>({}), [addr, setAddr] = useState("");
  const [err, setErr] = useState(""), [orders, setOrders] = useState<any[]>([]), [track, setTrack] = useState<number | null>(null), [loading, setLoading] = useState(true);
  const loadOrders = () => api("/api/orders/history").then(setOrders).catch(() => {});
  useEffect(() => { getPos().then(p => { setPos(p); api(`/api/restaurants?lat=${p[0]}&lon=${p[1]}`).then(setRs).finally(() => setLoading(false)); }); loadOrders(); }, []);
  const open = async (r: any) => { setRest(r); setCart({}); setMenu(await api(`/api/restaurants/${r.id}/menu`)); };
  const sum = menu.reduce((s, d) => s + d.price * (cart[d.id] || 0), 0);
  const order = async () => {
    try {
      setErr("");
      const o = await api("/api/orders", "POST", { restaurant_id: rest.id, address: addr, lat: pos[0], lon: pos[1], items: Object.entries(cart).filter(([, n]) => n > 0).map(([id, qty]) => ({ dish_id: +id, qty })) });
      setRest(null); setTrack(o.id); loadOrders();
    } catch (e: any) { setErr(e.message); }
  };
  if (track) return <Track id={track} onBack={() => { setTrack(null); loadOrders(); }} />;
  if (rest) return <div className="space-y-3">
    <button className="btn2" onClick={() => setRest(null)}>← Рестораны</button>
    <h2 className="text-xl font-bold">{rest.name}</h2><p className="text-sm text-neutral-500">{rest.address} · мин. заказ {rest.min_order} ₸ · доставка {rest.delivery_fee} ₸</p>
    {menu.length === 0 && <p className="card text-neutral-500">Меню пока пустое</p>}
    {menu.map(d => <div key={d.id} className={"card flex items-center justify-between " + (d.available ? "" : "opacity-40")}>
      <div><p className="font-medium">{d.name}</p><p className="text-sm text-neutral-500">{d.description}</p><p>{d.price} ₸</p></div>
      {d.available ? <div className="flex items-center gap-2"><button className="btn2" onClick={() => setCart({ ...cart, [d.id]: Math.max(0, (cart[d.id] || 0) - 1) })}>−</button><span>{cart[d.id] || 0}</span><button className="btn" onClick={() => setCart({ ...cart, [d.id]: (cart[d.id] || 0) + 1 })}>+</button></div> : <span className="text-sm">Нет в наличии</span>}
    </div>)}
    {sum > 0 && <div className="card">
      <input className="inp" placeholder="Адрес, подъезд, этаж, квартира, домофон" value={addr} onChange={e => setAddr(e.target.value)} />
      <p className="text-sm text-neutral-500">Нажмите на карте, чтобы указать точку доставки</p>
      <MapView center={pos} markers={[{ pos, label: "Доставка" }]} onPick={setPos} />
      <p className="font-semibold">Итого: {sum + rest.delivery_fee} ₸</p>
      {err && <p className="text-red-600 text-sm">{err}</p>}
      <button className="btn w-full" disabled={!addr} onClick={order}>Заказать</button></div>}
  </div>;
  return <div className="space-y-3">
    <input className="inp" placeholder="Поиск ресторана" value={q} onChange={e => setQ(e.target.value)} />
    {loading && <div className="card animate-pulse h-20" />}
    {!loading && rs.length === 0 && <p className="card text-neutral-500">Рядом пока нет ресторанов</p>}
    {rs.filter(r => r.name.toLowerCase().includes(q.toLowerCase())).map(r => <button key={r.id} onClick={() => open(r)} className="card w-full text-left">
      <p className="font-semibold">{r.name}</p><p className="text-sm text-neutral-500">{r.distance_km} км · доставка {r.delivery_fee} ₸ · от {r.min_order} ₸</p></button>)}
    {orders.length > 0 && <h3 className="font-semibold pt-2">Мои заказы</h3>}
    {orders.map(o => <div key={o.id} className="card flex justify-between items-center"><div><p>Заказ #{o.id} · {o.total} ₸</p><p className="text-sm text-neutral-500">{ST[o.status]}</p></div><button className="btn2" onClick={() => setTrack(o.id)}>Открыть</button></div>)}
  </div>;
}
