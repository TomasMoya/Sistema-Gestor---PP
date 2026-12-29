import type { GeoLocation } from "../types";

/** Columnas de ubicación, iguales en `tasks` y `calendar_events`. */
export interface LocationColumns {
  ubicacion: string | null;
  latitud: number | null;
  longitud: number | null;
}

const UNNAMED_LOCATION = "Punto marcado en el mapa";

export function locationFromDb(row: LocationColumns): GeoLocation | undefined {
  if (row.latitud == null || row.longitud == null) return undefined;
  return { label: row.ubicacion ?? "", lat: row.latitud, lng: row.longitud };
}

export function locationToDb(location: GeoLocation | undefined): LocationColumns {
  if (!location) return { ubicacion: null, latitud: null, longitud: null };
  return { ubicacion: location.label.trim() || null, latitud: location.lat, longitud: location.lng };
}

export function locationLabel(location: GeoLocation): string {
  return location.label || UNNAMED_LOCATION;
}

function isCoordinate(value: unknown, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= max;
}

/**
 * Valida la ubicación del body de un POST/PATCH. Si no viene, no devuelve campos (un PATCH parcial,
 * como marcar una tarea hecha, no la toca); si viene, latitud y longitud van siempre juntas.
 */
export function readLocationFields(body: Record<string, unknown>): { fields: Partial<LocationColumns> } | { error: string } {
  if (!("latitud" in body) && !("longitud" in body) && !("ubicacion" in body)) return { fields: {} };

  const { latitud, longitud, ubicacion } = body;
  if (latitud == null && longitud == null) return { fields: { ubicacion: null, latitud: null, longitud: null } };
  if (!isCoordinate(latitud, 90) || !isCoordinate(longitud, 180)) {
    return { error: "latitud y longitud deben enviarse juntas y ser coordenadas válidas" };
  }
  return { fields: { ubicacion: typeof ubicacion === "string" ? ubicacion.trim() || null : null, latitud, longitud } };
}
