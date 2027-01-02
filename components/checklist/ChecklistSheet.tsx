"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Icon } from "@/components/ui/Icon";
import { IconButton } from "@/components/ui/IconButton";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { cn } from "@/lib/cn";
import { useLatestLoad } from "@/lib/hooks/useLatestLoad";
import { checklistRepository } from "@/lib/repositories/checklist-repository";
import type { ChecklistItem, ChecklistParent } from "@/lib/types";
import { ChecklistAddRow } from "./ChecklistAddRow";

interface ChecklistSheetProps {
  parent: ChecklistParent;
  /** Título de la tarea o el evento, para saber de quién es la checklist. */
  parentTitle: string;
  /** Solo lectura (pantalla Hoy): se ve el progreso pero no se tilda, agrega ni borra. */
  readOnly?: boolean;
  onClose: () => void;
}

/**
 * Hoja con la checklist de una tarea o un evento: ítems tildables y alta/baja de ítems. Sin contador
 * ni barra de progreso (decisión del usuario): lo tildado se ve en cada fila.
 * Tildar y borrar son optimistas (vuelven atrás si la API falla). Quien la abre desde un detalle que
 * ya es una hoja debe mostrarla EN LUGAR de esa hoja, nunca encima.
 */
export function ChecklistSheet({ parent, parentTitle, readOnly, onClose }: ChecklistSheetProps) {
  const [items, setItems] = useState<ChecklistItem[]>();
  const [loadError, setLoadError] = useState(false);
  const [actionError, setActionError] = useState<string>();
  const [adding, setAdding] = useState(false);
  const startLoad = useLatestLoad();

  async function load() {
    const isLatest = startLoad();
    setLoadError(false);
    setItems(undefined);
    try {
      const loaded = await checklistRepository.listItems(parent);
      if (isLatest()) setItems(loaded);
    } catch {
      if (isLatest()) setLoadError(true);
    }
  }

  useEffect(() => {
    // Patrón estándar de carga de datos de la app (igual que TaskDetailScreen), no estado derivado.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    // Recarga solo si cambia de padre (no por una nueva referencia del mismo objeto).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parent.type, parent.id]);

  async function handleToggle(item: ChecklistItem) {
    setActionError(undefined);
    const done = !item.done;
    setItems((current) => current?.map((i) => (i.id === item.id ? { ...i, done } : i)));
    try {
      await checklistRepository.setDone(item.id, done);
    } catch {
      setItems((current) => current?.map((i) => (i.id === item.id ? { ...i, done: item.done } : i)));
      setActionError("No se pudo guardar el cambio. Probá de nuevo.");
    }
  }

  async function handleDelete(item: ChecklistItem) {
    setActionError(undefined);
    const previous = items;
    setItems((current) => current?.filter((i) => i.id !== item.id));
    try {
      await checklistRepository.deleteItem(item.id);
    } catch {
      setItems(previous);
      setActionError("No se pudo eliminar el ítem. Probá de nuevo.");
    }
  }

  async function handleAdd(text: string) {
    setActionError(undefined);
    setAdding(true);
    try {
      const created = await checklistRepository.addItems(parent, [text]);
      setItems((current) => [...(current ?? []), ...created]);
    } catch {
      setActionError("No se pudo agregar el ítem. Probá de nuevo.");
    } finally {
      setAdding(false);
    }
  }

  const total = items?.length ?? 0;
  const typeLabel = parent.type === "task" ? "Tarea" : "Evento";

  return (
    <Sheet
      title="Checklist"
      onClose={onClose}
      footer={
        <Button variant="filled" onClick={onClose}>
          {readOnly ? "Cerrar" : "Listo"}
        </Button>
      }
    >
      <p className={cn("gp-checklist__owner", `gp-type--${parent.type}`)}>
        {typeLabel} · {parentTitle}
      </p>

      {loadError && <ErrorState text="No se pudo cargar la checklist." onRetry={() => void load()} />}
      {!loadError && !items && <Skeleton count={3} />}

      {items && (
        <>
          {total === 0 && (
            <EmptyState
              icon="checklist"
              text={readOnly ? "Esta checklist no tiene ítems." : "Todavía no hay ítems. Agregá el primero abajo."}
            />
          )}

          {total > 0 && (
            <ul className="gp-checklist" aria-label={`Checklist de ${parentTitle}`}>
              {items.map((item) => (
                <li key={item.id} className={cn("gp-checklist__item", item.done && "is-done")}>
                  {readOnly ? (
                    <span className="gp-checklist__status" role="img" aria-label={item.done ? "Hecho" : "Pendiente"}>
                      <span className="gp-check__box">
                        <Icon name="check" />
                      </span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="gp-check"
                      role="checkbox"
                      aria-checked={item.done}
                      aria-label={`${item.done ? "Hecho" : "Marcar"}: ${item.text}`}
                      onClick={() => void handleToggle(item)}
                    >
                      <span className="gp-check__box">
                        <Icon name="check" />
                      </span>
                    </button>
                  )}
                  <span className="gp-checklist__text">{item.text}</span>
                  {!readOnly && (
                    <IconButton icon="delete" ariaLabel={`Eliminar: ${item.text}`} onClick={() => void handleDelete(item)} />
                  )}
                </li>
              ))}
            </ul>
          )}

          {actionError && (
            <div className="gp-alert" role="alert">
              <Icon name="error" />
              {actionError}
            </div>
          )}

          {readOnly ? (
            <p className="gp-field__hint">Desde Hoy la checklist es de solo lectura. Para tildar o agregar ítems, abrila desde Tareas, Calendario o Mapa.</p>
          ) : (
            <ChecklistAddRow id={`checklist-${parent.id}-new`} onAdd={handleAdd} disabled={adding} />
          )}
        </>
      )}
    </Sheet>
  );
}
