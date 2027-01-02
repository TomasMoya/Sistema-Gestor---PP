import { RowMenu } from "@/components/ui/RowMenu";
import { cn } from "@/lib/cn";

interface CalendarEventRowProps {
  title: string;
  description?: string;
  done: boolean;
  onEdit: () => void;
  onDelete: () => void;
  /** Abre la checklist del evento (los eventos de Calendario no tienen hoja de detalle). */
  onChecklist: () => void;
}

/** Fila de evento en la agenda de Calendario: título, descripción opcional, etiqueta "Evento" y menú ⋮ (checklist/editar/eliminar). Tachado si ya pasó. */
export function CalendarEventRow({ title, description, done, onEdit, onDelete, onChecklist }: CalendarEventRowProps) {
  return (
    <li className={cn("gp-item", "gp-type--event", done && "gp-item--done")}>
      <div className="gp-item__body">
        <div className="gp-item__title">{title}</div>
        {description && <div className="gp-item__meta">{description}</div>}
      </div>
      <div className="gp-item__trail">
        <span className="gp-typetag">Evento</span>
        <RowMenu
          ariaLabel={`Más opciones: ${title}`}
          items={[
            { label: "Checklist", icon: "checklist", onSelect: onChecklist },
            { label: "Editar", onSelect: onEdit },
            { label: "Eliminar", tone: "danger", onSelect: onDelete },
          ]}
        />
      </div>
    </li>
  );
}
