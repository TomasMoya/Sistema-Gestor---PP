import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { formatLongDate } from "@/lib/format";
import { locationLabel } from "@/lib/mapa/location";
import type { CalendarEventEntry } from "@/lib/types";

interface EventDetailContentProps {
  event: CalendarEventEntry;
  /** Sin estas acciones el detalle es de solo lectura (pantalla Hoy: no se puede editar desde ahí). */
  onEdit?: () => void;
  onDelete?: () => void;
  /** Abre la checklist del evento; se muestra aunque no haya editar/eliminar (Hoy, solo lectura). */
  onChecklist?: () => void;
}

/** Detalle de un evento: fecha, categoría, ubicación y descripción (solo lo que tenga). */
export function EventDetailContent({ event, onEdit, onDelete, onChecklist }: EventDetailContentProps) {
  return (
    <>
      <div className="gp-detail__head">
        <h2 className="gp-detail__title">{event.title}</h2>
      </div>
      <dl className="gp-facts">
        {event.date && (
          <>
            <dt>
              <Icon name="event" />
              Fecha
            </dt>
            <dd>{formatLongDate(event.date)}</dd>
          </>
        )}
        {event.category && (
          <>
            <dt>
              <Icon name="label" />
              Categoría
            </dt>
            <dd>{event.category.name}</dd>
          </>
        )}
        {event.location && (
          <>
            <dt>
              <Icon name="location_on" />
              Ubicación
            </dt>
            <dd>{locationLabel(event.location)}</dd>
          </>
        )}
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
      {(onEdit || onDelete || onChecklist) && (
        <div className="gp-actions">
          {onEdit && (
            <Button variant="outlined" icon="edit" onClick={onEdit}>
              Editar
            </Button>
          )}
          {onChecklist && (
            <Button variant="outlined" icon="checklist" onClick={onChecklist}>
              Checklist
            </Button>
          )}
          {onDelete && (
            <Button variant="text" icon="delete" onClick={onDelete}>
              Eliminar
            </Button>
          )}
        </div>
      )}
    </>
  );
}
