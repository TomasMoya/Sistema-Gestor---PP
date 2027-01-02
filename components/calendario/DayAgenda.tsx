import { diffInCalendarDays, formatWeekdayDay, parseISODate } from "@/lib/format";
import type { CalendarItem } from "@/lib/calendario/calendar-items";
import { EmptyState } from "@/components/ui/EmptyState";
import { GroupedList } from "@/components/ui/GroupedList";
import { CalendarEventRow } from "./CalendarEventRow";
import { CalendarPaymentRow } from "./CalendarPaymentRow";
import { CalendarTaskRow } from "./CalendarTaskRow";

interface DayAgendaProps {
  selectedDate: string;
  items: CalendarItem[];
  today: Date;
  onToggleTask: (id: string, done: boolean) => void;
  onEditEvent: (id: string) => void;
  onDeleteEvent: (id: string) => void;
  onChecklistEvent: (id: string) => void;
}

/** "Hoy, martes 27" / "Mañana, miércoles 28" / "Jueves 29". */
function formatAgendaHeading(selectedDate: string, today: Date): string {
  const diff = diffInCalendarDays(parseISODate(selectedDate), today);
  const weekdayDay = formatWeekdayDay(selectedDate);
  if (diff === 0) return `Hoy, ${weekdayDay}`;
  if (diff === 1) return `Mañana, ${weekdayDay}`;
  return weekdayDay.charAt(0).toUpperCase() + weekdayDay.slice(1);
}

/** Agenda del día seleccionado: tareas, pagos y eventos de ese día, agrupados; oculta los grupos vacíos. */
export function DayAgenda({ selectedDate, items, today, onToggleTask, onEditEvent, onDeleteEvent, onChecklistEvent }: DayAgendaProps) {
  const tasks = items.filter((item) => item.type === "task");
  const payments = items.filter((item) => item.type === "payment");
  const events = items.filter((item) => item.type === "event");

  return (
    <section className="gp-section" aria-label="Agenda del día">
      <div className="gp-section__head gp-agenda-head">
        <h2 className="gp-section__title">{formatAgendaHeading(selectedDate, today)}</h2>
        <span className="gp-section__meta">
          {items.length} {items.length === 1 ? "elemento" : "elementos"}
        </span>
      </div>

      {items.length === 0 && <EmptyState icon="event_available" text="Nada para este día." />}

      {tasks.length > 0 && (
        <>
          <div className="gp-group-label">Tareas del día</div>
          <GroupedList aria-label="Tareas del día">
            {tasks.map((item) => (
              <CalendarTaskRow
                key={item.id}
                task={item.task}
                today={today}
                onToggle={(done) => onToggleTask(item.task.id, done)}
              />
            ))}
          </GroupedList>
        </>
      )}

      {payments.length > 0 && (
        <>
          <div className="gp-group-label">Pagos</div>
          <GroupedList aria-label="Pagos">
            {payments.map((item) => (
              <CalendarPaymentRow key={item.id} title={item.title} amountLabel={item.amountLabel} done={item.done} />
            ))}
          </GroupedList>
        </>
      )}

      {events.length > 0 && (
        <>
          <div className="gp-group-label">Eventos</div>
          <GroupedList aria-label="Eventos">
            {events.map((item) => (
              <CalendarEventRow
                key={item.id}
                title={item.title}
                description={item.description}
                done={item.done}
                onEdit={() => onEditEvent(item.id)}
                onDelete={() => onDeleteEvent(item.id)}
                onChecklist={() => onChecklistEvent(item.id)}
              />
            ))}
          </GroupedList>
        </>
      )}
    </section>
  );
}
