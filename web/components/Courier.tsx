"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { api, DEF, getPos, ST, P } from "@/lib/api";
const MapView = dynamic(() => import("./MapView"), { ssr: false });
export default function Courier() {
  const [on, setOn] = useState(false), [offers, setOffers] = useState<any[]>([]), [act, setAct] = useState<any[]>([]), [code, setCode] = useState(""), [pos, setPos] = useState<P>(DEF), [err, setErr] = useState(""), [eta, setEta] = useState("");
  const load = () => { api("/api/courier/offers").then(setOffers).catch(() => {}); api("/api/courier/active").then(setAct).catch(() => {}); };
  const sendLoc = async () => { const p = await getPos(); setPos(p); await api("/api/courier/location", "POST", { lat: p[0], lon: p[1] }).catch(() => {}); };
  useEffect(() => { load(); }, []);
  useEffect(() => { if (!on) return; const t = setInterval(() => { sendLoc(); load(); }, 4000); return () => clearInterval(t); }, [on]);
  const run = async (fn: () => Promise<any>) => { try { setErr(""); await fn(); load(); } catch (e: any) { setErr(e.message); } };
  const toggle = () => run(async () => { await api(`/api/courier/${on ? "offline" : "online"}`, "POST"); if (!on) await sendLoc(); setOn(!on); });
  const post = (id: number, a: string, body?: any) => run(() => api(`/api/courier/orders/${id}/${a}`, "POST", body ?? {}));
  return <div className="space-y-3">
    <div className="card flex items-center justify-between"><span className="font-semibold">{on ? "Онлайн" : "Оффлайн"}</span><button className={on ? "btn2" : "btn"} onClick={toggle}>{on ? "Уйти оффлайн" : "Выйти на линию"}</button></div>
    {err && <p className="text-red-600 text-sm">{err}</p>}
    {on && offers.length === 0 && act.length === 0 && <p className="card text-neutral-500">Ждём заказы…</p>}
    {offers.map(o => <div key={o.id} className="card"><p className="font-semibold">Новый заказ #{o.id}</p>
      <p className="text-sm">До ресторана: {o.km_to_restaurant ?? "?"} км · доставка: {o.km_delivery} км · заработок ≈ {o.delivery_fee} ₸</p><p className="text-sm text-neutral-500">{o.address}</p>
      <div className="flex gap-2"><button className="btn" onClick={() => post(o.id, "accept")}>Принять</button><button className="btn2" onClick={() => post(o.id, "reject")}>Отклонить</button></div></div>)}
    {act.map(o => <div key={o.id} className="card"><p className="font-semibold">Заказ #{o.id} · {ST[o.status]}</p><p className="text-sm text-neutral-500">{o.address}{o.comment ? " · " + o.comment : ""}</p>
      {eta && <p className="text-sm">{eta}</p>}
      <MapView center={pos} markers={[{ pos, label: "Я" }, { pos: [o.rest_lat, o.rest_lon], label: "Ресторан" }, { pos: [o.lat, o.lon], label: "Клиент" }]} route={o.status === "picked_up" ? [pos, [o.lat, o.lon]] : [pos, [o.rest_lat, o.rest_lon]]} onEta={setEta} />
      {o.status === "courier_assigned" && <button className="btn w-full" disabled={!o.ready} onClick={() => post(o.id, "picked-up")}>{o.ready ? "Забрал заказ" : "Ждём, пока ресторан приготовит"}</button>}
      {o.status === "picked_up" && <div className="flex gap-2"><input className="inp" placeholder="Код от клиента" value={code} onChange={e => setCode(e.target.value)} /><button className="btn" onClick={() => post(o.id, "delivered", { code })}>Доставлен</button></div>}
    </div>)}
  </div>;
}
