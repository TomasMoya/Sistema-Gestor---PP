import { RowMenu } from "@/components/ui/RowMenu";
import { cn } from "@/lib/cn";

interface CalendarEventRowProps {
  title: string;
  description?: string;
  done: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

/** Fila de evento en la agenda de Calendario: título, descripción opcional, etiqueta "Evento" y menú ⋮ (editar/eliminar). Tachado si ya pasó. */
export function CalendarEventRow({ title, description, done, onEdit, onDelete }: CalendarEventRowProps) {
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
            { label: "Editar", onSelect: onEdit },
            { label: "Eliminar", tone: "danger", onSelect: onDelete },
          ]}
        />
      </div>
    </li>
  );
}
