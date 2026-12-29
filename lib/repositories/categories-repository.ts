import { DEFAULT_CATEGORY_COLOR } from "../category-color";
import { apiFetch } from "../supabase-browser";
import type { CategoryRef } from "../types";
import type { Category, TipoCategoria } from "@/types/category";

const DEFAULT_CATEGORY_ICON = "label";

export interface CreateCategoryInput {
  nombre: string;
  tipo: TipoCategoria;
  icono?: string | null;
  /** `#rrggbb` */
  color?: string;
}

function categoryInputToDbFields(input: CreateCategoryInput) {
  return { nombre: input.nombre, tipo: input.tipo, icono: input.icono ?? null, color: input.color ?? null };
}

export interface CategoriesRepository {
  /** Por defecto excluye las categorías auto-creadas para metas de ahorro (no son elegibles a mano). */
  listCategories(opts?: { includeGoals?: boolean }): Promise<Category[]>;
  createCategory(input: CreateCategoryInput): Promise<Category>;
}

export const categoriesRepository: CategoriesRepository = {
  async listCategories(opts) {
    const res = await apiFetch(`/api/categories${opts?.includeGoals ? "?includeGoals=true" : ""}`);
    if (!res.ok) throw new Error("No se pudieron cargar las categorías");
    return res.json();
  },
  async createCategory(input) {
    const res = await apiFetch("/api/categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(categoryInputToDbFields(input)),
    });
    if (!res.ok) throw new Error("No se pudo guardar la categoría");
    return res.json();
  },
};

/**
 * Mapa id -> CategoryRef (nombre, icono y color resueltos), para denormalizar en tareas, eventos y
 * gastos. Incluye las categorías de metas de ahorro (para resolver los depósitos en "Gastos por
 * categoría"), que no tienen color propio y usan `--primary`.
 */
export async function fetchCategoryMap(): Promise<Map<string, CategoryRef>> {
  const categories = await categoriesRepository.listCategories({ includeGoals: true });
  const map = new Map<string, CategoryRef>();
  for (const category of categories) {
    map.set(category.id, {
      id: category.id,
      name: category.nombre,
      icon: category.icono ?? DEFAULT_CATEGORY_ICON,
      colorVar: category.savings_goal_id != null ? "var(--primary)" : (category.color ?? DEFAULT_CATEGORY_COLOR),
    });
  }
  return map;
}
