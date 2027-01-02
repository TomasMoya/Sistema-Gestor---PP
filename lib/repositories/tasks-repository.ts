import { addDays, toISODate } from "../format";
import { apiFetch } from "../supabase-browser";
import { fetchCategoryMap } from "./categories-repository";
import { addChecklistAfterCreate } from "./checklist-repository";
import { locationFromDb, locationToDb } from "../mapa/location";
import type { CategoryRef, GeoLocation, Priority, Task } from "../types";
import type { Task as DbTask } from "@/types/task";

type CategoryMap = Map<string, CategoryRef>;

export interface CreateTaskInput {
  title: string;
  dueDate?: string;
  priority: Priority;
  /** Id de una fila de `categories`. */
  category?: string;
  amount?: number; // céntimos
  location?: GeoLocation;
  /** Ítems de checklist a crear junto con la tarea (solo al crear; después se gestionan aparte). */
  checklist?: string[];
}

/**
 * Puerto que desacopla la UI de dónde viven los datos. Esta implementación llama a la API real
 * (`/api/tasks`), respaldada por Supabase; antes hubo una versión en memoria con datos simulados.
 */
export interface TasksRepository {
  listTasks(): Promise<Task[]>;
  getTask(id: string): Promise<Task | null>;
  setTaskDone(id: string, done: boolean): Promise<Task>;
  postpone(id: string, days: number): Promise<Task>;
  setDueDate(id: string, dueDate?: string): Promise<Task>;
  createTask(input: CreateTaskInput): Promise<Task>;
  updateTask(id: string, input: CreateTaskInput): Promise<Task>;
  deleteTask(id: string): Promise<void>;
  restoreTask(id: string): Promise<Task>;
}

const PRIORITY_TO_DB: Record<Priority, DbTask["prioridad"]> = { high: "alta", medium: "media", low: "baja" };
const PRIORITY_FROM_DB: Record<DbTask["prioridad"], Priority> = { alta: "high", media: "medium", baja: "low" };

function toTask(row: DbTask, categoryMap: CategoryMap): Task {
  return {
    id: row.id,
    title: row.titulo,
    dueDate: row.fecha_vencimiento ?? undefined,
    priority: PRIORITY_FROM_DB[row.prioridad],
    category: row.category_id ? categoryMap.get(row.category_id) : undefined,
    note: row.nota ?? undefined,
    amount: row.costo_previsto != null ? Math.round(row.costo_previsto * 100) : undefined,
    location: locationFromDb(row),
    done: row.estado === "hecho",
    paymentId: row.es_pago ? row.id : undefined,
  };
}

async function parseTaskResponse(res: Response): Promise<Task> {
  if (!res.ok) throw new Error("No se pudo guardar la tarea");
  const row: DbTask = await res.json();
  const categoryMap = await fetchCategoryMap();
  return toTask(row, categoryMap);
}

function taskInputToDbFields(input: CreateTaskInput) {
  return {
    titulo: input.title,
    fecha_vencimiento: input.dueDate ?? null,
    prioridad: PRIORITY_TO_DB[input.priority],
    category_id: input.category ?? null,
    costo_previsto: input.amount != null ? input.amount / 100 : null,
    es_pago: input.amount != null,
    ...locationToDb(input.location),
  };
}

export const tasksRepository: TasksRepository = {
  async listTasks() {
    const [res, categoryMap] = await Promise.all([apiFetch("/api/tasks"), fetchCategoryMap()]);
    if (!res.ok) throw new Error("No se pudieron cargar las tareas");
    const rows: DbTask[] = await res.json();
    return rows.map((row) => toTask(row, categoryMap));
  },

  async getTask(id) {
    const res = await apiFetch(`/api/tasks/${id}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error("No se pudo cargar la tarea");
    const row: DbTask = await res.json();
    const categoryMap = await fetchCategoryMap();
    return toTask(row, categoryMap);
  },

  async setTaskDone(id, done) {
    const res = await apiFetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: done ? "hecho" : "pendiente" }),
    });
    return parseTaskResponse(res);
  },

  async postpone(id, days) {
    const current = await apiFetch(`/api/tasks/${id}`);
    if (!current.ok) throw new Error("No se pudo cargar la tarea");
    const row: DbTask = await current.json();
    const fecha_vencimiento = row.fecha_vencimiento ? addDays(row.fecha_vencimiento, days) : toISODate(new Date());

    const res = await apiFetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fecha_vencimiento }),
    });
    return parseTaskResponse(res);
  },

  async setDueDate(id, dueDate) {
    const res = await apiFetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fecha_vencimiento: dueDate ?? null }),
    });
    return parseTaskResponse(res);
  },

  async createTask(input) {
    const res = await apiFetch("/api/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(taskInputToDbFields(input)),
    });
    const task = await parseTaskResponse(res);
    await addChecklistAfterCreate({ type: "task", id: task.id }, input.checklist);
    return task;
  },

  async updateTask(id, input) {
    const res = await apiFetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(taskInputToDbFields(input)),
    });
    return parseTaskResponse(res);
  },

  async deleteTask(id) {
    const res = await apiFetch(`/api/tasks/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("No se pudo eliminar la tarea");
  },

  async restoreTask(id) {
    const res = await apiFetch(`/api/tasks/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eliminado: false }),
    });
    return parseTaskResponse(res);
  },
};
