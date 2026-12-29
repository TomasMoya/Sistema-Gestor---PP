export type TipoCategoria = "gasto" | "ingreso";

export interface Category {
  id: string;
  user_id: string;
  nombre: string;
  tipo: TipoCategoria;
  icono: string | null;
  /** `#rrggbb`. Nulo en las categorías de metas, que usan el color primario. */
  color: string | null;
  /** No nula cuando esta categoría fue auto-creada para una meta de ahorro (se filtra del selector normal). */
  savings_goal_id: string | null;
  /** No nula cuando esta categoría está compartida con un grupo de gestión. */
  group_id: string | null;
  created_at: string;
}

export type CategoryInsert = Pick<Category, "user_id" | "nombre" | "tipo"> &
  Partial<Pick<Category, "icono" | "color" | "savings_goal_id" | "group_id">>;
