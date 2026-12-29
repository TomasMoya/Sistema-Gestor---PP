import { preconnect } from "react-dom";
import { MapaScreen } from "@/components/mapa/MapaScreen";

export default function MapaPage() {
  // Abre la conexión con el servidor del fondo mientras todavía se resuelve la sesión.
  preconnect("https://tiles.openfreemap.org", { crossOrigin: "anonymous" });
  return <MapaScreen />;
}
