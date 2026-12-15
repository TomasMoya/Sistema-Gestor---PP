import { apiFetch } from "../supabase-browser";
import type { GoalIcon, SavingsGoal } from "../types";
import type { Coins } from "../coins/coin";
import type { SavingsGoal as DbSavingsGoal } from "@/types/savings-goal";
import type { Transaction as DbTransaction } from "@/types/transaction";

type DbGoalWithSaved = DbSavingsGoal & { ahorrado: number };
type DbGoalDetail = DbGoalWithSaved & { depositos: DbTransaction[] };

export interface CreateSavingsGoalInput {
  name: string;
  icon: GoalIcon;
  targetAmount: number; // céntimos
  currency: Coins;
  targetMonth?: string; // yyyy-mm
  /** "Ya tengo ahorrado": se registra como el primer depósito, con fecha de hoy. */
  initialAmount?: number; // céntimos
}

export interface SavingsGoalsRepository {
  listGoals(): Promise<SavingsGoal[]>;
  getGoal(id: string): Promise<SavingsGoal | null>;
  createGoal(input: CreateSavingsGoalInput): Promise<SavingsGoal>;
  /** El monto se recorta del lado del servidor a lo que falte para completar la meta. */
  createDeposit(goalId: string, amount: number): Promise<{ goal: SavingsGoal; depositId: string }>;
}

function toSavingsGoal(row: DbGoalWithSaved, deposits?: DbTransaction[]): SavingsGoal {
  return {
    id: row.id,
    name: row.nombre,
    icon: row.icono as GoalIcon,
    targetAmount: Math.round(row.objetivo * 100),
    savedAmount: Math.round(row.ahorrado * 100),
    currency: row.moneda as Coins,
    targetMonth: row.plazo ? row.plazo.slice(0, 7) : undefined,
    achievedAt: row.logrado_at ?? undefined,
    deposits: deposits?.map((d) => ({ id: d.id, date: d.fecha, amount: Math.round(d.monto * 100) })),
  };
}

export const savingsGoalsRepository: SavingsGoalsRepository = {
  async listGoals() {
    const res = await apiFetch("/api/savings-goals");
    if (!res.ok) throw new Error("No se pudieron cargar las metas");
    const rows: DbGoalWithSaved[] = await res.json();
    return rows.map((row) => toSavingsGoal(row));
  },

  async getGoal(id) {
    const res = await apiFetch(`/api/savings-goals/${id}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error("No se pudo cargar la meta");
    const row: DbGoalDetail = await res.json();
    return toSavingsGoal(row, row.depositos);
  },

  async createGoal(input) {
    const res = await apiFetch("/api/savings-goals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        nombre: input.name,
        icono: input.icon,
        objetivo: input.targetAmount / 100,
        moneda: input.currency,
        plazo: input.targetMonth ? `${input.targetMonth}-01` : undefined,
        ahorradoInicial: input.initialAmount ? input.initialAmount / 100 : undefined,
      }),
    });
    if (!res.ok) throw new Error("No se pudo crear la meta");
    const row: DbGoalWithSaved = await res.json();
    return toSavingsGoal(row);
  },

  async createDeposit(goalId, amount) {
    const res = await apiFetch(`/api/savings-goals/${goalId}/deposits`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ monto: amount / 100 }),
    });
    if (!res.ok) throw new Error("No se pudo registrar el depósito");
    const { goal, deposito }: { goal: DbGoalWithSaved; deposito: DbTransaction } = await res.json();
    return { goal: toSavingsGoal(goal), depositId: deposito.id };
  },
};
