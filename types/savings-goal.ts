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
  created_at: string;
}

export type SavingsGoalInsert = Pick<SavingsGoal, "user_id" | "nombre" | "objetivo" | "moneda"> &
  Partial<Pick<SavingsGoal, "icono" | "plazo">>;
