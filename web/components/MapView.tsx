"use client";
import { useEffect, useRef } from "react";
import type { P } from "@/lib/api";
type Props = { center: P; markers?: { pos: P; label: string }[]; route?: [P, P]; onPick?: (p: P) => void; onEta?: (s: string) => void };
export default function MapView({ center, markers = [], route, onPick, onEta }: Props) {
  const el = useRef<HTMLDivElement>(null), map = useRef<any>(null), grp = useRef<any>(null), L = useRef<any>(null);
  const draw = async () => {
    if (!grp.current) return;
    const l = L.current; grp.current.clearLayers();
    markers.forEach(m => l.circleMarker(m.pos, { radius: 9, color: "#111", fillColor: "#fc0", fillOpacity: 1 }).bindTooltip(m.label, { permanent: true, direction: "top" }).addTo(grp.current));
    if (route) {
      try {
        const [a, b] = route;
        const r = await (await fetch(`https://router.project-osrm.org/route/v1/driving/${a[1]},${a[0]};${b[1]},${b[0]}?overview=full&geometries=geojson`)).json();
        const rt = r.routes[0];
        if (!grp.current) return;
        l.polyline(rt.geometry.coordinates.map((c: number[]) => [c[1], c[0]]), { color: "#2563eb" }).addTo(grp.current);
        onEta?.(`${(rt.distance / 1000).toFixed(1)} км, ~${Math.ceil(rt.duration / 60)} мин`);
      } catch {}
    }
  };
  useEffect(() => {
    import("leaflet").then(mod => {
      if (!el.current || map.current) return;
      L.current = mod;
      const mp = mod.map(el.current).setView(center, 13);
      mod.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { attribution: "© OpenStreetMap" }).addTo(mp);
      grp.current = mod.layerGroup().addTo(mp); map.current = mp;
      if (onPick) mp.on("click", (e: any) => onPick([e.latlng.lat, e.latlng.lng]));
      draw();
    });
    return () => { map.current?.remove(); map.current = null; grp.current = null; };
  }, []);
  useEffect(() => { draw(); }, [JSON.stringify(markers), JSON.stringify(route)]);
  return <div ref={el} className="h-72 w-full rounded-2xl" />;
}
