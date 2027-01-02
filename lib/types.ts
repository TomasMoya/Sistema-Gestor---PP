import type { Coins } from "./coins/coin";

export type Priority = "high" | "medium" | "low";

/** Categoría resuelta para mostrar en la UI (nombre/icono vienen de la tabla `categories`). */
export interface CategoryRef {
  id: string;
  name: string;
  icon: string;
  /** Color CSS: el propio de la categoría (`#rrggbb`) o `var(--primary)` si es de una meta. */
  colorVar: string;
}

/** Lugar de una tarea o evento. Tenerlo es lo que hace que aparezca en Mapa. */
export interface GeoLocation {
  /** Nombre a mostrar; vacío si el punto se marcó a mano sin ponerle nombre. */
  label: string;
  lat: number;
  lng: number;
}

export interface Task {
  id: string;
  title: string;
  dueDate?: string; // ISO yyyy-mm-dd
  priority: Priority;
  category?: CategoryRef;
  /** Sustituye a la etiqueta de categoría en los metadatos cuando quiere decir algo más específico. */
  note?: string;
  amount?: number; // céntimos
  location?: GeoLocation;
  done: boolean;
  /** Presente cuando la tarea también es un pago (es_pago): su id es el mismo que el de la tarea. */
  paymentId?: string;
}

export interface UpcomingPayment {
  id: string;
  concept: string;
  amount: number; // céntimos
  dueDate: string;
  taskId?: string;
  paid: boolean;
}

export interface CategorySpend {
  id: string;
  name: string;
  icon: string;
  colorVar: string;
  amount: number; // céntimos
}

export interface MonthSummary {
  month: string; // yyyy-mm
  income: number; // céntimos
  expenses: number; // céntimos
  budget: number; // céntimos
}

export interface FinanceData {
  summary: MonthSummary;
  upcomingPayments: UpcomingPayment[];
  categories: CategorySpend[];
}

/** Un gasto individual (vista "Ver detalle", §Gastos por categoría). */
export interface Movement {
  id: string;
  amount: number; // céntimos
  currency: Coins;
  date: string; // ISO yyyy-mm-dd
  note?: string;
  category?: CategoryRef;
  /** El usuario eligió mostrar este movimiento también en Calendario. */
  showInCalendar: boolean;
}

/** Evento propio del calendario (fila de `calendar_events` con tipo "evento"). */
export interface CalendarEventEntry {
  id: string;
  title: string;
  description?: string;
  /** ISO yyyy-mm-dd. Sin fecha, el evento se ve solo en Mapa. */
  date?: string;
  category?: CategoryRef;
  location?: GeoLocation;
}

/** Ítem tildable de la checklist de una tarea o un evento. */
export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

/** De quién es una checklist: cada tarea o evento tiene (como mucho) una. */
export interface ChecklistParent {
  type: "task" | "event";
  id: string;
}

export type GoalIcon =
  | "directions_car"
  | "cottage"
  | "flight"
  | "school"
  | "health_and_safety"
  | "laptop_mac"
  | "savings";

/** Un depósito a una meta (en los datos, una transacción de gasto vinculada a la meta). */
export interface GoalDeposit {
  id: string;
  date: string; // ISO yyyy-mm-dd
  amount: number; // céntimos
}

export interface SavingsGoal {
  id: string;
  name: string;
  icon: GoalIcon;
  targetAmount: number; // céntimos
  savedAmount: number; // céntimos
  currency: Coins;
  targetMonth?: string; // yyyy-mm
  achievedAt?: string; // ISO
  /** Solo viene del detalle de una meta; en la lista no se pide (evita N+1). */
  deposits?: GoalDeposit[];
}
