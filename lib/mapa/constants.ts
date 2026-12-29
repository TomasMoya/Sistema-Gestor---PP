/** Vista inicial cuando todavía no hay ningún punto que encuadrar: Argentina. [lng, lat] */
export const DEFAULT_CENTER: [number, number] = [-64, -36];
export const DEFAULT_ZOOM = 3;
/** Zoom al enfocar un lugar puntual (se distinguen las calles). */
export const PLACE_ZOOM = 14;

const STYLE_URL = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
};

/** Fondo del mapa según el tema activo de la app. */
export function currentMapStyle(): string {
  return document.documentElement.dataset.theme === "dark" ? STYLE_URL.dark : STYLE_URL.light;
}

/** Textos de los controles de MapLibre en español. */
export const MAP_LOCALE = {
  "Map.Title": "Mapa",
  "Marker.Title": "Punto en el mapa",
  "NavigationControl.ZoomIn": "Acercar",
  "NavigationControl.ZoomOut": "Alejar",
  "NavigationControl.ResetBearing": "Orientar al norte",
  "AttributionControl.ToggleAttribution": "Mostrar u ocultar créditos del mapa",
};
