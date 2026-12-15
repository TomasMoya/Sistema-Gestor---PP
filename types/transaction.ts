import type { Coins } from "@/lib/coins/coin";

export type TipoTransaccion = "ingreso" | "gasto";

export interface Transaction {
  id: string;
  user_id: string;
  category_id: string | null;
  task_id: string | null;
  tipo: TipoTransaccion;
  monto: number;
  currency: Coins;
  fecha: string;
  descripcion: string | null;
  limite: number | null;
  eliminado: boolean;
  en_calendario: boolean;
  /** No nula cuando esta transacción es un depósito a una meta de ahorro. */
  savings_goal_id: string | null;
  /** No nulo cuando esta transacción está compartida con un grupo de gestión. */
  group_id: string | null;
  created_at: string;
}

export type TransactionInsert = Pick<Transaction, "user_id" | "tipo" | "monto"> &
  Partial<
    Pick<
      Transaction,
      "category_id" | "task_id" | "currency" | "fecha" | "descripcion" | "limite" | "en_calendario" | "savings_goal_id" | "group_id"
    >
  >;

export type TransactionUpdate = Partial<
  Pick<
    Transaction,
    | "category_id"
    | "task_id"
    | "tipo"
    | "monto"
    | "currency"
    | "fecha"
    | "descripcion"
    | "limite"
    | "eliminado"
    | "en_calendario"
    | "savings_goal_id"
  >
>;
