import { cn } from "@/lib/cn";

interface CalendarPaymentRowProps {
  title: string;
  amountLabel: string;
  done: boolean;
}

/** Fila de pago en la agenda de Calendario: concepto, importe y etiqueta de tipo "Pago". Tachado si ya está hecho/pagado. */
export function CalendarPaymentRow({ title, amountLabel, done }: CalendarPaymentRowProps) {
  return (
    <li className={cn("gp-item", "gp-type--payment", done && "gp-item--done")}>
      <div className="gp-item__body">
        <div className="gp-item__title">{title}</div>
        <div className="gp-item__meta">
          <span className="gp-num">{amountLabel}</span>
        </div>
      </div>
      <div className="gp-item__trail">
        <span className="gp-typetag">Pago</span>
      </div>
    </li>
  );
}
