import { formatCurrency } from "../format";
import type { CalendarEventEntry, Movement, Task } from "../types";

export type CalendarItemType = "task" | "payment" | "event";

interface CalendarItemBase {
  id: string;
  date: string; // yyyy-mm-dd
  type: CalendarItemType;
  title: string;
  done: boolean;
}

/**
 * Un día del calendario puede traer una tarea (interactiva: casilla + prioridad) o un pago, que
 * puede venir de una tarea con `es_pago` o de un movimiento de Finanzas marcado "mostrar en
 * calendario" — ambos se muestran igual (solo lectura: título + importe ya formateado).
 */
export type CalendarItem =
  | (CalendarItemBase & { type: "task"; task: Task })
  | (CalendarItemBase & { type: "payment"; amountLabel: string })
  | (CalendarItemBase & { type: "event"; description?: string });

export const CALENDAR_TYPE_LABEL: Record<CalendarItemType, string> = {
  task: "Tarea",
  payment: "Pago",
  event: "Evento",
};

/** Tareas con fecha de vencimiento → ítems de calendario (pago si `es_pago`, tarea si no). */
export function tasksToCalendarItems(tasks: Task[]): CalendarItem[] {
  const items: CalendarItem[] = [];
  for (const task of tasks) {
    if (!task.dueDate) continue;
    if (task.paymentId) {
      items.push({
        id: task.id,
        date: task.dueDate,
        type: "payment",
        title: task.title,
        done: task.done,
        amountLabel: formatCurrency(task.amount ?? 0),
      });
    } else {
      items.push({ id: task.id, date: task.dueDate, type: "task", title: task.title, done: task.done, task });
    }
  }
  return items;
}

/**
 * Movimientos de Finanzas marcados "mostrar en calendario" → ítems de tipo pago. No tienen un
 * estado "hecho" propio (a diferencia de las tareas-pago): se tachan cuando su fecha ya pasó.
 */
export function movementsToCalendarItems(movements: Movement[], todayIso: string): CalendarItem[] {
  return movements.map((movement) => ({
    id: movement.id,
    date: movement.date,
    type: "payment",
    title: movement.note || movement.category?.name || "Gasto",
    done: movement.date <= todayIso,
    amountLabel: formatCurrency(movement.amount, movement.currency),
  }));
}

/** Eventos con fecha → ítems de tipo evento (sin fecha se ven solo en Mapa). Se tachan cuando su fecha ya pasó. */
export function eventsToCalendarItems(events: CalendarEventEntry[], todayIso: string): CalendarItem[] {
  const items: CalendarItem[] = [];
  for (const event of events) {
    if (!event.date) continue;
    items.push({
      id: event.id,
      date: event.date,
      type: "event",
      title: event.title,
      done: event.date < todayIso,
      description: event.description,
    });
  }
  return items;
}

/** Agrupa los ítems por día (`yyyy-mm-dd`), para buscar los de una celda o de la agenda en O(1). */
export function groupCalendarItemsByDate(items: CalendarItem[]): Map<string, CalendarItem[]> {
  const map = new Map<string, CalendarItem[]>();
  for (const item of items) {
    const list = map.get(item.date);
    if (list) list.push(item);
    else map.set(item.date, [item]);
  }
  return map;
}
