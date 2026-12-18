import { convertTotal, monthKeyToDate, toISODate } from "../format";
import { apiFetch } from "../supabase-browser";
import { fetchCategoryMap } from "./categories-repository";
import type { CategoryRef, FinanceData, Movement } from "../types";
import type { Coins } from "../coins/coin";
import type { Task as DbTask } from "@/types/task";
import type { Transaction as DbTransaction } from "@/types/transaction";

export interface CreateMovementInput {
  type: "ingreso" | "gasto";
  amount: number; // céntimos
  currency: Coins;
  /** Id de una fila de `categories`. */
  category?: string;
  date: string;
  note?: string;
  /** Si se marca, el movimiento también aparece en Calendario (además de en Finanzas). */
  showInCalendar?: boolean;
}

/**
 * Puerto que desacopla la UI de dónde viven los datos. Esta implementación llama a la API real
 * (`/api/transactions` y `/api/tasks`), respaldada por Supabase. No hay todavía presupuestos
 * mensuales configurables desde la UI, así que `summary.budget` queda en 0 (la tarjeta de
 * resumen ya oculta la barra de presupuesto cuando vale 0).
 */
export interface FinanceRepository {
  /** `displayCurrency`: moneda base del usuario (ver `user_data.moneda`), en la que se convierten los totales. */
  getMonthData(month: string, displayCurrency: Coins): Promise<FinanceData>;
  /** El mes del movimiento lo determina `input.date`, no hace falta pasarlo aparte. */
  createMovement(input: CreateMovementInput): Promise<void>;
  /** Gastos individuales del mes (vista "Ver detalle"), no agrupados por categoría. */
  listMovements(month: string): Promise<Movement[]>;
  /** Todos los movimientos marcados "mostrar en Calendario" (sin filtrar por mes ni tipo). */
  listCalendarMovements(): Promise<Movement[]>;
  /** Todos los movimientos (ingreso y gasto) de un día puntual (pantalla Hoy), sin filtrar por "mostrar en Calendario". */
  listMovementsForDate(date: string): Promise<Movement[]>;
  updateMovement(id: string, input: CreateMovementInput): Promise<void>;
  deleteMovement(id: string): Promise<void>;
  restoreMovement(id: string): Promise<void>;
}

function monthRange(month: string): { desde: string; hasta: string } {
  const start = monthKeyToDate(month);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
  return { desde: toISODate(start), hasta: toISODate(end) };
}

function movementInputToDbFields(input: CreateMovementInput) {
  return {
    tipo: input.type,
    monto: input.amount / 100,
    currency: input.currency,
    category_id: input.category ?? null,
    fecha: input.date,
    descripcion: input.note ?? null,
    en_calendario: input.showInCalendar ?? false,
  };
}

function toMovement(row: DbTransaction, categoryMap: Map<string, CategoryRef & { colorVar: string }>): Movement {
  return {
    id: row.id,
    amount: Math.round(row.monto * 100),
    currency: row.currency,
    date: row.fecha,
    note: row.descripcion ?? undefined,
    category: row.category_id ? categoryMap.get(row.category_id) : undefined,
    showInCalendar: row.en_calendario,
  };
}

export const financeRepository: FinanceRepository = {
  async getMonthData(month, displayCurrency) {
    const { desde, hasta } = monthRange(month);

    const [transactionsRes, tasksRes, categoryMap] = await Promise.all([
      apiFetch(`/api/transactions?desde=${desde}&hasta=${hasta}`),
      apiFetch("/api/tasks"),
      fetchCategoryMap(),
    ]);
    if (!transactionsRes.ok) throw new Error("No se pudieron cargar los movimientos");
    if (!tasksRes.ok) throw new Error("No se pudieron cargar las tareas");

    const transactions: DbTransaction[] = await transactionsRes.json();
    const tasks: DbTask[] = await tasksRes.json();

    const incomeEntries: { amount: number; currency: Coins }[] = [];
    const expenseEntries: { amount: number; currency: Coins }[] = [];
    const byCategory = new Map<string, { amount: number; currency: Coins }[]>();
    for (const tx of transactions) {
      const entry = { amount: Math.round(tx.monto * 100), currency: tx.currency };
      if (tx.tipo === "ingreso") {
        incomeEntries.push(entry);
      } else {
        expenseEntries.push(entry);
        if (tx.category_id) {
          const entries = byCategory.get(tx.category_id) ?? [];
          entries.push(entry);
          byCategory.set(tx.category_id, entries);
        }
      }
    }

    const [income, expenses, categoryAmounts] = await Promise.all([
      convertTotal(incomeEntries, displayCurrency),
      convertTotal(expenseEntries, displayCurrency),
      Promise.all(
        [...byCategory.entries()].map(
          async ([categoryId, entries]) => [categoryId, await convertTotal(entries, displayCurrency)] as const,
        ),
      ),
    ]);
    const categoryAmountMap = new Map(categoryAmounts);

    const categories = [...categoryAmountMap.entries()]
      .map(([categoryId, amount]) => {
        const category = categoryMap.get(categoryId);
        return category ? { id: category.id, name: category.name, icon: category.icon, colorVar: category.colorVar, amount } : null;
      })
      .filter((c): c is NonNullable<typeof c> => c !== null);

    const upcomingPayments = tasks
      .filter((task) => task.es_pago && task.fecha_vencimiento?.startsWith(month))
      .map((task) => ({
        id: task.id,
        concept: task.titulo,
        amount: task.costo_previsto != null ? Math.round(task.costo_previsto * 100) : 0,
        dueDate: task.fecha_vencimiento as string,
        taskId: task.id,
        paid: task.estado === "hecho",
      }));

    return {
      summary: { month, income, expenses, budget: 0 },
      upcomingPayments,
      categories,
    };
  },

  async createMovement(input) {
    const res = await apiFetch("/api/transactions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(movementInputToDbFields(input)),
    });
    if (!res.ok) throw new Error("No se pudo guardar el movimiento");
  },

  async listMovements(month) {
    const { desde, hasta } = monthRange(month);
    const [res, categoryMap] = await Promise.all([
      apiFetch(`/api/transactions?tipo=gasto&desde=${desde}&hasta=${hasta}`),
      fetchCategoryMap(),
    ]);
    if (!res.ok) throw new Error("No se pudieron cargar los movimientos");
    const rows: DbTransaction[] = await res.json();
    return rows.map((row) => toMovement(row, categoryMap));
  },

  async listCalendarMovements() {
    const [res, categoryMap] = await Promise.all([
      apiFetch("/api/transactions?en_calendario=true"),
      fetchCategoryMap(),
    ]);
    if (!res.ok) throw new Error("No se pudieron cargar los movimientos del calendario");
    const rows: DbTransaction[] = await res.json();
    return rows.map((row) => toMovement(row, categoryMap));
  },

  async listMovementsForDate(date) {
    const [res, categoryMap] = await Promise.all([
      apiFetch(`/api/transactions?desde=${date}&hasta=${date}`),
      fetchCategoryMap(),
    ]);
    if (!res.ok) throw new Error("No se pudieron cargar los movimientos de hoy");
    const rows: DbTransaction[] = await res.json();
    return rows.map((row) => toMovement(row, categoryMap));
  },

  async updateMovement(id, input) {
    const res = await apiFetch(`/api/transactions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(movementInputToDbFields(input)),
    });
    if (!res.ok) throw new Error("No se pudo guardar el movimiento");
  },

  async deleteMovement(id) {
    const res = await apiFetch(`/api/transactions/${id}`, { method: "DELETE" });
    if (!res.ok) throw new Error("No se pudo eliminar el movimiento");
  },

  async restoreMovement(id) {
    const res = await apiFetch(`/api/transactions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eliminado: false }),
    });
    if (!res.ok) throw new Error("No se pudo deshacer");
  },
};
