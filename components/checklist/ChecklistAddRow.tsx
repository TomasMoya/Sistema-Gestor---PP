"use client";

import { useState, type KeyboardEvent } from "react";
import { IconButton } from "@/components/ui/IconButton";

interface ChecklistAddRowProps {
  id: string;
  onAdd: (text: string) => void | Promise<void>;
  disabled?: boolean;
  autoFocus?: boolean;
}

/**
 * Campo "Nuevo ítem" + botón Agregar. Enter también agrega (sin enviar el formulario que lo
 * contenga) y el foco queda en el campo para cargar varios seguidos: por eso `disabled` solo
 * bloquea el botón y el envío, nunca el campo (deshabilitarlo le quitaría el foco).
 */
export function ChecklistAddRow({ id, onAdd, disabled, autoFocus }: ChecklistAddRowProps) {
  const [text, setText] = useState("");

  async function add() {
    const value = text.trim();
    if (!value || disabled) return;
    setText("");
    await onAdd(value);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      void add();
    }
  }

  return (
    <div className="gp-checklist__add">
      <input
        id={id}
        className="gp-field__control"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Nuevo ítem (p. ej. llevar documentación)"
        aria-label="Nuevo ítem de la checklist"
        maxLength={200}
        autoFocus={autoFocus}
      />
      <IconButton icon="add" ariaLabel="Agregar ítem" onClick={() => void add()} disabled={disabled || !text.trim()} />
    </div>
  );
}
