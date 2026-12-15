export interface CalendarEvent {
  id: string;
  user_id: string;
  titulo: string;
  descripcion: string | null;
  fecha: string; // yyyy-mm-dd
  eliminado: boolean;
  created_at: string;
}

export type CalendarEventInsert = Pick<CalendarEvent, "user_id" | "titulo" | "fecha"> &
  Partial<Pick<CalendarEvent, "descripcion">>;

export type CalendarEventUpdate = Partial<Pick<CalendarEvent, "titulo" | "descripcion" | "fecha" | "eliminado">>;
