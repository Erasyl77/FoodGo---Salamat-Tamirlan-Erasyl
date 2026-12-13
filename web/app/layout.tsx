import "leaflet/dist/leaflet.css";
import "./globals.css";
export const metadata = { title: "FoodGo" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="ru"><body><main className="mx-auto max-w-xl p-4 space-y-4">{children}</main></body></html>;
}
