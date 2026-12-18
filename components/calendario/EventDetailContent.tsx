import { Icon } from "@/components/ui/Icon";
import { formatLongDate } from "@/lib/format";
import type { CalendarEventEntry } from "@/lib/types";

interface EventDetailContentProps {
  event: CalendarEventEntry;
}

/** Detalle de solo lectura de un evento (pantalla Hoy: no se puede editar desde ahí). */
export function EventDetailContent({ event }: EventDetailContentProps) {
  return (
    <>
      <div className="gp-detail__head">
        <h2 className="gp-detail__title">{event.title}</h2>
      </div>
      <dl className="gp-facts">
        <dt>
          <Icon name="event" />
          Fecha
        </dt>
        <dd>{formatLongDate(event.date)}</dd>
        {event.description && (
          <>
            <dt>
              <Icon name="notes" />
              Descripción
            </dt>
            <dd>{event.description}</dd>
          </>
        )}
      </dl>
    </>
  );
}
