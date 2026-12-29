import { apiFetch } from "../supabase-browser";

export interface GeocodeResult {
  /** Nombre corto para guardar ("Avenida Corrientes 1234, Buenos Aires"). */
  label: string;
  /** Dirección completa, para distinguir resultados parecidos. */
  detail: string;
  lat: number;
  lng: number;
  /** Se encontró la calle pero no la altura pedida: el punto hay que corregirlo a mano. */
  approximate: boolean;
}

export const geocodeRepository = {
  async search(query: string): Promise<GeocodeResult[]> {
    const res = await apiFetch(`/api/geocode?q=${encodeURIComponent(query)}`);
    if (!res.ok) throw new Error("No se pudo buscar la dirección");
    return res.json();
  },
};
