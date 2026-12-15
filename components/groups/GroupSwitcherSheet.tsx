"use client";

import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { cn } from "@/lib/cn";
import type { Group } from "@/types/group";

interface GroupSwitcherSheetProps {
  groups: Group[];
  activeGroupId: string | null;
  onClose: () => void;
  onSelect: (groupId: string | null) => void;
  onCreate: () => void;
}

/**
 * Lista desplegable del ícono "Grupos" de la navegación: "Mis tareas" (contexto personal) +
 * cada grupo + "Crear grupo" al final. Elegir una fila cambia el contexto activo (ver
 * `GroupProvider`), que filtra Tareas/Finanzas/Calendario sin mezclar lo personal con lo grupal.
 */
export function GroupSwitcherSheet({ groups, activeGroupId, onClose, onSelect, onCreate }: GroupSwitcherSheetProps) {
  return (
    <Sheet title="Grupos" onClose={onClose}>
      <ul className="gp-list gp-choice" aria-label="Contexto activo">
        <li aria-current={activeGroupId === null ? "true" : undefined}>
          <button type="button" className={cn("gp-item", "gp-item--link", "gp-type--neutral")} onClick={() => onSelect(null)}>
            <span className="gp-item__lead" aria-hidden="true">
              <Icon name="person" />
            </span>
            <span className="gp-item__body">
              <span className="gp-item__title">Personal</span>
            </span>
          </button>
        </li>
        {groups.map((group) => (
          <li key={group.id} aria-current={group.id === activeGroupId ? "true" : undefined}>
            <button type="button" className={cn("gp-item", "gp-item--link", "gp-type--neutral")} onClick={() => onSelect(group.id)}>
              <span className="gp-item__lead" aria-hidden="true">
                <Icon name="groups" />
              </span>
              <span className="gp-item__body">
                <span className="gp-item__title">{group.nombre}</span>
              </span>
            </button>
          </li>
        ))}
        <li>
          <button type="button" className={cn("gp-item", "gp-item--link", "gp-type--neutral")} onClick={onCreate}>
            <span className="gp-item__lead" aria-hidden="true">
              <Icon name="add" />
            </span>
            <span className="gp-item__body">
              <span className="gp-item__title">Crear grupo</span>
            </span>
          </button>
        </li>
      </ul>
    </Sheet>
  );
}
