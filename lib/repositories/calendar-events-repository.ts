import { apiFetch } from "../supabase-browser";
import { locationFromDb, locationToDb } from "../mapa/location";
import { fetchCategoryMap } from "./categories-repository";
import { addChecklistAfterCreate } from "./checklist-repository";
import type { CalendarEventEntry, CategoryRef, GeoLocation } from "../types";
import type { CalendarEvent as DbCalendarEvent } from "@/types/calendar-event";

export interface CreateCalendarEventInput {
  title: string;
  description?: string;
  /** yyyy-mm-dd. Opcional si hay ubicación: tiene que estar al menos una de las dos. */
  date?: string;
  /** Id de una fila de `categories`. */
  category?: string;
  location?: GeoLocation;
  /** Ítems de checklist a crear junto con el evento (solo al crear; después se gestionan aparte). */
  checklist?: string[];
}

export interface CalendarEventsRepository {
  listEvents(): Promise<CalendarEventEntry[]>;
  getEvent(id: string): Promise<CalendarEventEntry | null>;
  createEvent(input: CreateCalendarEventInput): Promise<CalendarEventEntry>;
  updateEvent(id: string, input: CreateCalendarEventInput): Promise<CalendarEventEntry>;
  deleteEvent(id: string): Promise<void>;
  restoreEvent(id: string): Promise<CalendarEventEntry>;
}

function eventInputToDbFields(input: CreateCalendarEventInput) {
  return {
    titulo: input.title,
    descripcion: input.description ?? null,
    fecha: input.date ?? null,
    category_id: input.category ?? null,
    ...locationToDb(input.location),
  };
}

function toCalendarEvent(row: DbCalendarEvent, categoryMap: Map<string, CategoryRef>): CalendarEventEntry {
  return {
    id: row.id,
    title: row.titulo,
    description: row.descripcion ?? undefined,
    date: row.fecha ?? undefined,
    category: row.category_id ? categoryMap.get(row.category_id) : undefined,
    location: locationFromDb(row),
  };
}

async function parseEventResponse(res: Response): Promise<CalendarEventEntry> {
  const [row, categoryMap] = await Promise.all([res.json() as Promise<DbCalendarEvent>, fetchCategoryMap()]);
  return toCalendarEvent(row, categoryMap);
}

export const calendarEventsRepository: CalendarEventsRepository = {
  async listEvents() {
    const [res, categoryMap] = await Promise.all([apiFetch("/api/calendar-events"), fetchCategoryMap()]);
    if (!res.ok) throw new Error("No se pudieron cargar los eventos");
    const rows: DbCalendarEvent[] = await res.json();
    return rows.map((row) => toCalendarEvent(row, categoryMap));
  },
  async getEvent(id) {
    const res = await apiFetch(`/api/calendar-events/${id}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error("No se pudo cargar el evento");
    return parseEventResponse(res);
  },
  async createEvent(input) {
    const res = await apiFetch("/api/calendar-events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(eventInputToDbFields(input)),
    });
    if (!res.ok) throw new Error("No se pudo guardar el evento");
    const event = await parseEventResponse(res);
    await addChecklistAfterCreate({ type: "event", id: event.id }, input.checklist);
    return event;
  },
  async updateEvent(id, input) {
    const res = await apiFetch(`/api/calendar-events/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(eventInputToDbFields(input)),
    });
    if (!res.ok) throw new Error("No se pudo guardar el evento");
    return parseEventResponse(res);
  },
  async deleteEvent(id) {
    const res = await apiFetch(`/api/calendar-events/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("No se pudo eliminar el evento");
  },
  async restoreEvent(id) {
    const res = await apiFetch(`/api/calendar-events/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eliminado: false }),
    });
    if (!res.ok) throw new Error("No se pudo restaurar el evento");
    return parseEventResponse(res);
  },
};
