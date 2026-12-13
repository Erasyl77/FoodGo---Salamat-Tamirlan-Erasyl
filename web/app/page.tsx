"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import Auth from "@/components/Auth";
import Customer from "@/components/Customer";
import Restaurant from "@/components/Restaurant";
import Courier from "@/components/Courier";
const TABS: Record<string, string> = { customer: "Клиент", restaurant: "Ресторан", courier: "Курьер" };
export default function Home() {
  const [me, setMe] = useState<any>(null), [tab, setTab] = useState(""), [ready, setReady] = useState(false);
  const load = () => api("/api/me").then(u => { setMe(u); setTab(u.roles.split(",").find((r: string) => TABS[r]) || ""); }).catch(() => setMe(null)).finally(() => setReady(true));
  useEffect(() => { load(); }, []);
  if (!ready) return null;
  if (!me) return <Auth onDone={load} />;
  const roles = me.roles.split(",").filter((r: string) => TABS[r]);
  return <>
    <header className="flex items-center justify-between"><div className="flex gap-2">{roles.map((r: string) => <button key={r} className={tab === r ? "btn" : "btn2"} onClick={() => setTab(r)}>{TABS[r]}</button>)}</div>
      <button className="text-sm text-neutral-500" onClick={() => { localStorage.removeItem("t"); setMe(null); }}>Выйти</button></header>
    {tab === "customer" && <Customer />}{tab === "restaurant" && <Restaurant />}{tab === "courier" && <Courier />}
  </>;
}
