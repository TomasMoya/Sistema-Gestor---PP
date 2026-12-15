export interface CalendarEvent {
  id: string;
  user_id: string;
  titulo: string;
  descripcion: string | null;
  fecha: string; // yyyy-mm-dd
  eliminado: boolean;
  /** No nulo cuando este evento está compartido con un grupo de gestión. */
  group_id: string | null;
  created_at: string;
}

export type CalendarEventInsert = Pick<CalendarEvent, "user_id" | "titulo" | "fecha"> &
  Partial<Pick<CalendarEvent, "descripcion" | "group_id">>;

export type CalendarEventUpdate = Partial<Pick<CalendarEvent, "titulo" | "descripcion" | "fecha" | "eliminado">>;
