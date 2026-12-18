import { Icon } from "@/components/ui/Icon";
import { formatCurrency, formatLongDate } from "@/lib/format";
import type { Movement } from "@/lib/types";

interface MovementDetailContentProps {
  movement: Movement;
}

/** Detalle de solo lectura de un movimiento (pantalla Hoy: no se puede editar desde ahí). */
export function MovementDetailContent({ movement }: MovementDetailContentProps) {
  return (
    <>
      <div className="gp-detail__head">
        <h2 className="gp-detail__title">{movement.note || movement.category?.name || "Gasto"}</h2>
      </div>
      <dl className="gp-facts">
        <dt>
          <Icon name="event" />
          Fecha
        </dt>
        <dd>{formatLongDate(movement.date)}</dd>
        <dt>
          <Icon name="payments" />
          Importe
        </dt>
        <dd className="gp-num">{formatCurrency(movement.amount, movement.currency)}</dd>
        {movement.category && (
          <>
            <dt>
              <Icon name={movement.category.icon} />
              Categoría
            </dt>
            <dd>{movement.category.name}</dd>
          </>
        )}
      </dl>
    </>
  );
}
