"use client";

import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/lib/cn";

export type CreateKind = "task" | "movement" | "event";

interface CreateChooserSheetProps {
  onClose: () => void;
  onChoose: (kind: CreateKind) => void;
  /** Limita las opciones (Mapa solo muestra tareas y eventos). */
  kinds?: CreateKind[];
}

const OPTIONS: { kind: CreateKind; typeClass: string; icon: string; title: string; meta: string }[] = [
  { kind: "task", typeClass: "gp-type--task", icon: "task_alt", title: "Tarea", meta: "Algo que tenés que hacer" },
  { kind: "movement", typeClass: "gp-type--payment", icon: "payments", title: "Finanza", meta: "Un ingreso o gasto" },
  { kind: "event", typeClass: "gp-type--event", icon: "event", title: "Evento", meta: "Algo que pasa en una fecha" },
];

/** Primer paso del "+" de Calendario: elegir qué crear. Cada opción abre su propio formulario. */
export function CreateChooserSheet({ onClose, onChoose, kinds }: CreateChooserSheetProps) {
  const options = kinds ? OPTIONS.filter((option) => kinds.includes(option.kind)) : OPTIONS;

  return (
    <Sheet
      title="¿Qué querés crear?"
      onClose={onClose}
      footer={
        <Button variant="text" onClick={onClose}>
          Cancelar
        </Button>
      }
    >
      <ul className="gp-list gp-choice" aria-label="Tipo de elemento">
        {options.map((option) => (
          <li key={option.kind}>
            <button type="button" className={cn("gp-item", "gp-item--link", option.typeClass)} onClick={() => onChoose(option.kind)}>
              <span className="gp-item__lead" aria-hidden="true">
                <Icon name={option.icon} />
              </span>
              <span className="gp-item__body">
                <span className="gp-item__title">{option.title}</span>
                <span className="gp-item__meta">{option.meta}</span>
              </span>
              <span className="gp-item__trail" aria-hidden="true">
                <Icon name="chevron_right" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
