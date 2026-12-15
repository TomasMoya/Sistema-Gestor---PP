import { cn } from "@/lib/cn";
import { CALENDAR_TYPE_LABEL, type CalendarItem } from "@/lib/calendario/calendar-items";
import { formatRelativeSoon, formatWeekdayShort, parseISODate } from "@/lib/format";

interface UpcomingDaysListProps {
  items: CalendarItem[];
  today: Date;
  onSelectDate: (iso: string) => void;
}

function metaFor(item: CalendarItem, today: Date): string {
  if (item.type === "payment") return item.amountLabel;
  if (item.type === "event") return item.description ?? formatRelativeSoon(item.date, today) ?? "";
  const relative = item.task.dueDate ? formatRelativeSoon(item.task.dueDate, today) : null;
  return [relative, item.task.category?.name].filter(Boolean).join(" · ");
}

/** "Próximos días": los siguientes elementos tras el día seleccionado, con bloque de fecha a la izquierda. */
export function UpcomingDaysList({ items, today, onSelectDate }: UpcomingDaysListProps) {
  return (
    <ul className="gp-list" aria-label="Próximos días">
      {items.map((item) => (
        <li
          key={item.id}
          className={cn("gp-item", "gp-item--link", `gp-type--${item.type}`, item.done && "gp-item--done")}
          onClick={() => onSelectDate(item.date)}
        >
          <div className="gp-datebox">
            {formatWeekdayShort(item.date)}
            <b>{parseISODate(item.date).getDate()}</b>
          </div>
          <div className="gp-item__body">
            <div className="gp-item__title">{item.title}</div>
            <div className="gp-item__meta">{metaFor(item, today)}</div>
          </div>
          <div className="gp-item__trail">
            <span className="gp-typetag">{CALENDAR_TYPE_LABEL[item.type]}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
