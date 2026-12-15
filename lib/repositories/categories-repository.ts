import { apiFetch } from "../supabase-browser";
import type { CategoryRef } from "../types";
import type { Category, TipoCategoria } from "@/types/category";

/** Solo hay 4 tokens de color de categoría en el sistema de diseño (§tokens.css): se ciclan por índice. */
const CATEGORY_COLOR_VARS = ["var(--cat-home)", "var(--cat-leisure)", "var(--cat-food)", "var(--cat-transport)"];
const DEFAULT_CATEGORY_ICON = "label";

export interface CreateCategoryInput {
  nombre: string;
  tipo: TipoCategoria;
  icono?: string | null;
}

function categoryInputToDbFields(input: CreateCategoryInput) {
  return { nombre: input.nombre, tipo: input.tipo, icono: input.icono ?? null };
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
 * Mapa id -> CategoryRef (nombre/icono resueltos, color cíclico), para denormalizar en tareas y
 * gastos. Incluye las categorías de metas de ahorro (para resolver los depósitos en "Gastos por
 * categoría"), pero con un color fijo (`--primary`) en vez de ciclar junto a las categorías
 * normales: así agregar una meta no corre el color del resto.
 */
export async function fetchCategoryMap(): Promise<Map<string, CategoryRef & { colorVar: string }>> {
  const categories = await categoriesRepository.listCategories({ includeGoals: true });
  const map = new Map<string, CategoryRef & { colorVar: string }>();
  let colorIndex = 0;
  for (const category of categories) {
    const isGoal = category.savings_goal_id != null;
    map.set(category.id, {
      id: category.id,
      name: category.nombre,
      icon: category.icono ?? DEFAULT_CATEGORY_ICON,
      colorVar: isGoal ? "var(--primary)" : CATEGORY_COLOR_VARS[colorIndex++ % CATEGORY_COLOR_VARS.length],
    });
  }
  return map;
}
