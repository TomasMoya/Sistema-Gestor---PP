export interface ChecklistItem {
  id: string;
  user_id: string;
  /** Exactamente uno de `task_id`/`event_id` es no nulo. */
  task_id: string | null;
  event_id: string | null;
  texto: string;
  hecho: boolean;
  orden: number;
  created_at: string;
}

export type ChecklistItemInsert = Pick<ChecklistItem, "user_id" | "texto" | "orden"> &
  Partial<Pick<ChecklistItem, "task_id" | "event_id" | "hecho">>;

export type ChecklistItemUpdate = Partial<Pick<ChecklistItem, "texto" | "hecho" | "orden">>;
