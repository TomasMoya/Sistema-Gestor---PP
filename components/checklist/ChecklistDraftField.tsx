"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { IconButton } from "@/components/ui/IconButton";
import { ChecklistAddRow } from "./ChecklistAddRow";

interface ChecklistDraftFieldProps {
  /** Prefijo de ids (uno por formulario, para que no choquen). */
  id: string;
  items: string[];
  onChange: (items: string[]) => void;
}

/**
 * Checklist en borrador dentro de los formularios de crear tarea/evento. Arranca plegada detrás de
 * "Agregar checklist"; los ítems se guardan recién cuando se guarda la tarea/evento (ver
 * `addChecklistAfterCreate`). Al editar no se usa: ahí la checklist vive en su propia hoja.
 */
export function ChecklistDraftField({ id, items, onChange }: ChecklistDraftFieldProps) {
  const [open, setOpen] = useState(items.length > 0);

  if (!open) {
    return (
      <div>
        <Button variant="tonal" icon="checklist" onClick={() => setOpen(true)}>
          Agregar checklist
        </Button>
      </div>
    );
  }

  return (
    <div className="gp-field">
      <label className="gp-field__label" htmlFor={`${id}-new`}>
        Checklist (opcional)
      </label>
      {items.length > 0 && (
        <ul className="gp-checklist" aria-label="Ítems de la checklist">
          {items.map((text, index) => (
            <li key={`${index}-${text}`} className="gp-checklist__item gp-checklist__item--draft">
              <span className="gp-checklist__bullet" aria-hidden="true" />
              <span className="gp-checklist__text">{text}</span>
              <IconButton
                icon="close"
                ariaLabel={`Quitar: ${text}`}
                onClick={() => onChange(items.filter((_, i) => i !== index))}
              />
            </li>
          ))}
        </ul>
      )}
      <ChecklistAddRow id={`${id}-new`} autoFocus onAdd={(text) => onChange([...items, text])} />
      <p className="gp-field__hint">Después la vas a poder tildar desde el botón «Checklist» del detalle.</p>
    </div>
  );
}
