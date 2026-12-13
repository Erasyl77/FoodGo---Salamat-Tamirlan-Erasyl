export type P = [number, number];
export const API = process.env.NEXT_PUBLIC_API || "http://localhost:8000";
export const DEF: P = [51.1282, 71.4304];
export const ST: Record<string, string> = {
  created: "Заказ отправлен ресторану", accepted: "Ресторан принял заказ", courier_assigned: "Курьер назначен",
  picked_up: "Курьер забрал заказ и едет к вам", delivered: "Заказ доставлен", rejected: "Ресторан отклонил заказ", cancelled: "Заказ отменён",
};
export async function api(path: string, method = "GET", body?: any) {
  const t = localStorage.getItem("t");
  const r = await fetch(API + path, { method, headers: { "Content-Type": "application/json", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (!r.ok) { const e = await r.json().catch(() => ({})); throw new Error(typeof e.detail === "string" ? e.detail : r.statusText); }
  return r.json();
}
export const wsUrl = (p: string) => API.replace("http", "ws") + p;
export const getPos = (): Promise<P> => new Promise(res => {
  if (!navigator.geolocation) return res(DEF);
  navigator.geolocation.getCurrentPosition(p => res([p.coords.latitude, p.coords.longitude]), () => res(DEF), { timeout: 4000 });
});
