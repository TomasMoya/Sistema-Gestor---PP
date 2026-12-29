import { DEFAULT_CATEGORY_COLOR } from "../category-color";
import type { CalendarEventEntry, Task } from "../types";
import type { Category } from "@/types/category";

export type MapPointKind = "task" | "event";

/** Fila que devuelve `/api/map-points` (columnas mínimas de `tasks` o `calendar_events`). */
export interface DbMapPoint {
  id: string;
  titulo: string;
  latitud: number;
  longitud: number;
  category_id: string | null;
  fecha: string | null;
  /** Solo en tareas. */
  estado?: "pendiente" | "hecho";
}

export interface MapPoint {
  /** Único entre tareas y eventos. */
  key: string;
  id: string;
  kind: MapPointKind;
  title: string;
  lat: number;
  lng: number;
  categoryId?: string;
  date?: string;
  /** Tarea hecha o evento que ya pasó. */
  done: boolean;
}

export interface MapGroup {
  /** Id de la categoría, o `NO_CATEGORY`. */
  key: string;
  name: string;
  color: string;
  points: MapPoint[];
}

export const NO_CATEGORY = "none";
export const NO_CATEGORY_COLOR = "var(--outline-strong)";

function toPoint(kind: MapPointKind, row: DbMapPoint, todayIso: string): MapPoint {
  return {
    key: `${kind}:${row.id}`,
    id: row.id,
    kind,
    title: row.titulo,
    lat: row.latitud,
    lng: row.longitud,
    categoryId: row.category_id ?? undefined,
    date: row.fecha ?? undefined,
    done: kind === "task" ? row.estado === "hecho" : row.fecha !== null && row.fecha < todayIso,
  };
}

export function toMapPoints(rows: { tasks: DbMapPoint[]; events: DbMapPoint[] }, todayIso: string): MapPoint[] {
  return [...rows.tasks.map((row) => toPoint("task", row, todayIso)), ...rows.events.map((row) => toPoint("event", row, todayIso))];
}

/** Punto de una tarea recién guardada; `null` si no tiene ubicación (no va al mapa). */
export function taskToMapPoint(task: Task): MapPoint | null {
  if (!task.location) return null;
  const { lat, lng } = task.location;
  return { key: `task:${task.id}`, id: task.id, kind: "task", title: task.title, lat, lng, categoryId: task.category?.id, date: task.dueDate, done: task.done };
}

export function eventToMapPoint(event: CalendarEventEntry, todayIso: string): MapPoint | null {
  if (!event.location) return null;
  const { lat, lng } = event.location;
  const done = event.date !== undefined && event.date < todayIso;
  return { key: `event:${event.id}`, id: event.id, kind: "event", title: event.title, lat, lng, categoryId: event.category?.id, date: event.date, done };
}

const collator = new Intl.Collator("es", { numeric: true });

/** Agrupa los puntos por categoría, en el orden de `categories`; "Sin categoría" al final. Omite las vacías; en cada una, los completados van al final. */
export function groupMapPoints(points: MapPoint[], categories: Category[]): MapGroup[] {
  const byCategory = new Map<string, MapPoint[]>(categories.map((category) => [category.id, []]));
  const uncategorized: MapPoint[] = [];
  const sorted = [...points].sort((a, b) => Number(a.done) - Number(b.done) || collator.compare(a.title, b.title));
  for (const point of sorted) {
    ((point.categoryId && byCategory.get(point.categoryId)) || uncategorized).push(point);
  }
  const groups: MapGroup[] = categories.map((category) => ({
    key: category.id,
    name: category.nombre,
    color: category.color ?? DEFAULT_CATEGORY_COLOR,
    points: byCategory.get(category.id)!,
  }));
  groups.push({ key: NO_CATEGORY, name: "Sin categoría", color: NO_CATEGORY_COLOR, points: uncategorized });
  return groups.filter((group) => group.points.length > 0);
}
