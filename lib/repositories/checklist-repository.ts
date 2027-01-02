import { apiFetch } from "../supabase-browser";
import type { ChecklistItem, ChecklistParent } from "../types";
import type { ChecklistItem as DbChecklistItem } from "@/types/checklist-item";

export interface ChecklistRepository {
  listItems(parent: ChecklistParent): Promise<ChecklistItem[]>;
  /** Agrega los ítems al final, en el orden dado. Ignora textos vacíos; sin ninguno no llama a la API. */
  addItems(parent: ChecklistParent, texts: string[]): Promise<ChecklistItem[]>;
  setDone(id: string, done: boolean): Promise<ChecklistItem>;
  renameItem(id: string, text: string): Promise<ChecklistItem>;
  deleteItem(id: string): Promise<void>;
}

function parentField(parent: ChecklistParent) {
  return parent.type === "task" ? "task_id" : "event_id";
}

function toChecklistItem(row: DbChecklistItem): ChecklistItem {
  return { id: row.id, text: row.texto, done: row.hecho };
}

async function patchItem(id: string, fields: Record<string, unknown>): Promise<ChecklistItem> {
  const res = await apiFetch(`/api/checklist-items/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  });
  if (!res.ok) throw new Error("No se pudo guardar el ítem");
  return toChecklistItem(await res.json());
}

/**
 * Guarda la checklist inicial recién creada la tarea/evento. Si falla, NO hace fallar el alta:
 * el padre ya existe, y un error ahí haría que el usuario reintente y lo duplique. Los ítems que
 * falten se pueden agregar después desde el botón "Checklist" del detalle.
 */
export async function addChecklistAfterCreate(parent: ChecklistParent, texts?: string[]): Promise<void> {
  if (!texts?.length) return;
  try {
    await checklistRepository.addItems(parent, texts);
  } catch (error) {
    console.error("No se pudo guardar la checklist inicial", error);
  }
}

export const checklistRepository: ChecklistRepository = {
  async listItems(parent) {
    const res = await apiFetch(`/api/checklist-items?${parentField(parent)}=${encodeURIComponent(parent.id)}`);
    if (!res.ok) throw new Error("No se pudo cargar la checklist");
    const rows: DbChecklistItem[] = await res.json();
    return rows.map(toChecklistItem);
  },

  async addItems(parent, texts) {
    const items = texts.map((t) => t.trim()).filter(Boolean);
    if (items.length === 0) return [];
    const res = await apiFetch("/api/checklist-items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ [parentField(parent)]: parent.id, items }),
    });
    if (!res.ok) throw new Error("No se pudo guardar la checklist");
    const rows: DbChecklistItem[] = await res.json();
    return rows.map(toChecklistItem);
  },

  setDone(id, done) {
    return patchItem(id, { hecho: done });
  },

  renameItem(id, text) {
    return patchItem(id, { texto: text });
  },

  async deleteItem(id) {
    const res = await apiFetch(`/api/checklist-items/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("No se pudo eliminar el ítem");
  },
};
