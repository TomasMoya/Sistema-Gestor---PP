import { apiFetch } from "../supabase-browser";
import type { CalendarEventEntry } from "../types";
import type { CalendarEvent as DbCalendarEvent } from "@/types/calendar-event";

export interface CreateCalendarEventInput {
  title: string;
  description?: string;
  date: string; // yyyy-mm-dd
}

export interface CalendarEventsRepository {
  listEvents(): Promise<CalendarEventEntry[]>;
  createEvent(input: CreateCalendarEventInput): Promise<CalendarEventEntry>;
  updateEvent(id: string, input: CreateCalendarEventInput): Promise<CalendarEventEntry>;
  deleteEvent(id: string): Promise<void>;
  restoreEvent(id: string): Promise<CalendarEventEntry>;
}

function eventInputToDbFields(input: CreateCalendarEventInput) {
  return { titulo: input.title, descripcion: input.description ?? null, fecha: input.date };
}

function toCalendarEvent(row: DbCalendarEvent): CalendarEventEntry {
  return {
    id: row.id,
    title: row.titulo,
    description: row.descripcion ?? undefined,
    date: row.fecha,
  };
}

export const calendarEventsRepository: CalendarEventsRepository = {
  async listEvents() {
    const res = await apiFetch("/api/calendar-events");
    if (!res.ok) throw new Error("No se pudieron cargar los eventos");
    const rows: DbCalendarEvent[] = await res.json();
    return rows.map(toCalendarEvent);
  },
  async createEvent(input) {
    const res = await apiFetch("/api/calendar-events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(eventInputToDbFields(input)),
    });
    if (!res.ok) throw new Error("No se pudo guardar el evento");
    return toCalendarEvent(await res.json());
  },
  async updateEvent(id, input) {
    const res = await apiFetch(`/api/calendar-events/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(eventInputToDbFields(input)),
    });
    if (!res.ok) throw new Error("No se pudo guardar el evento");
    return toCalendarEvent(await res.json());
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
    return toCalendarEvent(await res.json());
  },
};
