export interface CalendarEvent {
  id: string;
  user_id: string;
  category_id: string | null;
  titulo: string;
  descripcion: string | null;
  /** yyyy-mm-dd. Nula solo si el evento tiene ubicación (se ve en Mapa, no en Calendario). */
  fecha: string | null;
  ubicacion: string | null;
  latitud: number | null;
  longitud: number | null;
  eliminado: boolean;
  /** No nulo cuando este evento está compartido con un grupo de gestión. */
  group_id: string | null;
  created_at: string;
}

type CamposEditables = "category_id" | "titulo" | "descripcion" | "fecha" | "ubicacion" | "latitud" | "longitud";

export type CalendarEventInsert = Pick<CalendarEvent, "user_id" | "titulo"> &
  Partial<Pick<CalendarEvent, Exclude<CamposEditables, "titulo"> | "group_id">>;

export type CalendarEventUpdate = Partial<Pick<CalendarEvent, CamposEditables | "eliminado">>;
