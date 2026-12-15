export interface SavingsGoal {
  id: string;
  user_id: string;
  nombre: string;
  icono: string;
  objetivo: number;
  moneda: string;
  plazo: string | null; // date 'yyyy-mm-dd', siempre día 01
  logrado_at: string | null;
  eliminado: boolean;
  /** No nulo cuando esta meta está compartida con un grupo de gestión. */
  group_id: string | null;
  created_at: string;
}

export type SavingsGoalInsert = Pick<SavingsGoal, "user_id" | "nombre" | "objetivo" | "moneda"> &
  Partial<Pick<SavingsGoal, "icono" | "plazo" | "group_id">>;
