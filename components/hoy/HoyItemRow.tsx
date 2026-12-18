import { Icon } from "@/components/ui/Icon";
import { Tag } from "@/components/ui/Tag";
import { cn } from "@/lib/cn";
import { PRIORITY_TAG } from "@/lib/priority";
import type { CalendarItem } from "@/lib/calendario/calendar-items";

interface HoyItemRowProps {
  item: CalendarItem;
  onOpen: () => void;
}

/**
 * Fila de solo lectura de la pantalla Hoy: tarea, pago o evento del día, cada uno con su icono y
 * metadato propio. Nunca permite completar/editar/eliminar desde acá (ver handoff): un click
 * abre el detalle de ese registro, reutilizando el componente de detalle de cada dominio.
 */
export function HoyItemRow({ item, onOpen }: HoyItemRowProps) {
  const icon = item.type === "task" ? (item.task.category?.icon ?? "favorite") : item.type === "payment" ? "notifications" : "event";
  const meta =
    item.type === "task"
      ? (item.task.note ?? item.task.category?.name ?? "Tarea")
      : item.type === "payment"
        ? item.amountLabel
        : (item.description ?? "Evento");

  return (
    <li className={cn("gp-item", "gp-item--link", `gp-type--${item.type}`, item.done && "gp-item--done")} onClick={onOpen}>
      <span className="gp-item__lead" aria-hidden="true">
        <Icon name={icon} />
      </span>
      <div className="gp-item__body">
        <div className="gp-item__title">{item.title}</div>
        <div className="gp-item__meta">{meta}</div>
      </div>
      <div className="gp-item__trail">
        {item.type === "task" && !item.done && (
          <Tag variant={item.task.priority} icon={PRIORITY_TAG[item.task.priority].icon} label={PRIORITY_TAG[item.task.priority].label} />
        )}
        <Icon name="chevron_right" />
      </div>
    </li>
  );
}
