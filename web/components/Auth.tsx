"use client";
import { useState } from "react";
import { api } from "@/lib/api";
export default function Auth({ onDone }: { onDone: () => void }) {
  const [reg, setReg] = useState(false), [f, setF] = useState({ phone: "", password: "", name: "", role: "customer" }), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const set = (k: string) => (e: any) => setF({ ...f, [k]: e.target.value });
  const go = async () => {
    setBusy(true); setErr("");
    try { const r = await api(reg ? "/api/auth/register" : "/api/auth/login", "POST", reg ? f : { phone: f.phone, password: f.password }); localStorage.setItem("t", r.access_token); onDone(); }
    catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  };
  return <div className="card mt-10">
    <h1 className="text-2xl font-bold">FoodGo</h1>
    <input className="inp" placeholder="Телефон" value={f.phone} onChange={set("phone")} />
    <input className="inp" type="password" placeholder="Пароль" value={f.password} onChange={set("password")} />
    {reg && <><input className="inp" placeholder="Имя" value={f.name} onChange={set("name")} />
      <select className="inp" value={f.role} onChange={set("role")}><option value="customer">Я клиент</option><option value="courier">Я курьер</option></select></>}
    {err && <p className="text-red-600 text-sm">{err}</p>}
    <button className="btn w-full" disabled={busy} onClick={go}>{reg ? "Зарегистрироваться" : "Войти"}</button>
    <button className="text-sm text-neutral-500" onClick={() => setReg(!reg)}>{reg ? "Уже есть аккаунт" : "Нет аккаунта? Регистрация"}</button>
  </div>;
}
