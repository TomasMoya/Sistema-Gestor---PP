import type { GeoLocation } from "../types";

/** Ubicación mientras se edita: puede haber texto escrito sin que todavía haya un punto elegido. */
export interface LocationDraft {
  label: string;
  point: { lat: number; lng: number } | null;
}

export function toLocationDraft(location: GeoLocation | undefined): LocationDraft {
  return location ? { label: location.label, point: { lat: location.lat, lng: location.lng } } : { label: "", point: null };
}

/** Texto sin punto: no se puede guardar en silencio, porque se perdería y no aparecería en el mapa. */
export function isDraftIncomplete(draft: LocationDraft): boolean {
  return draft.point === null && draft.label.trim() !== "";
}

export function fromLocationDraft(draft: LocationDraft): GeoLocation | undefined {
  return draft.point ? { label: draft.label.trim(), ...draft.point } : undefined;
}
