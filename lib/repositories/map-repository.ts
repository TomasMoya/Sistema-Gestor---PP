import { getToday, toISODate } from "../format";
import { toMapPoints, type DbMapPoint, type MapPoint } from "../mapa/map-items";
import { apiFetch, getSupabaseBrowserClient } from "../supabase-browser";
import { categoriesRepository } from "./categories-repository";
import type { Category } from "@/types/category";

export interface MapData {
  points: MapPoint[];
  categories: Category[];
}

/** Última versión vista por usuario y grupo: volver a Mapa la muestra al instante mientras se actualiza de fondo. */
const cache = new Map<string, MapData>();

async function cacheKey(groupId: string | null): Promise<string | null> {
  const { data } = await getSupabaseBrowserClient().auth.getSession();
  const userId = data.session?.user.id;
  return userId ? `${userId}:${groupId ?? "personal"}` : null;
}

export function clearMapCache() {
  cache.clear();
}

export const mapRepository = {
  async getCached(groupId: string | null): Promise<MapData | null> {
    const key = await cacheKey(groupId);
    return (key && cache.get(key)) || null;
  },

  async saveCached(groupId: string | null, data: MapData): Promise<void> {
    const key = await cacheKey(groupId);
    if (key) cache.set(key, data);
  },

  /**
   * Puntos y categorías del contexto pedido. Devuelve `null` si el grupo activo cambió mientras se
   * armaba el pedido: `apiFetch` lo adjunta solo, así que la respuesta sería de otro contexto y no se
   * puede mostrar ni guardar como si fuera de este.
   */
  async load(groupId: string | null): Promise<MapData | null> {
    const [res, categories] = await Promise.all([apiFetch("/api/map-points"), categoriesRepository.listCategories()]);
    if (!res.ok) throw new Error("No se pudo cargar el mapa");
    if (new URL(res.url).searchParams.get("group_id") !== groupId) return null;
    const rows: { tasks: DbMapPoint[]; events: DbMapPoint[] } = await res.json();
    const data = { points: toMapPoints(rows, toISODate(getToday())), categories };
    await mapRepository.saveCached(groupId, data);
    return data;
  },
};
