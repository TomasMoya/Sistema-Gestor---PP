"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import type { CreateGroupInput } from "@/lib/repositories/groups-repository";

interface GroupFormSheetProps {
  onClose: () => void;
  onSubmit: (input: CreateGroupInput) => void;
}

/** Crea un grupo de gestión (solo nombre). Invitar a otras personas es un flujo aparte, todavía no implementado. */
export function GroupFormSheet({ onClose, onSubmit }: GroupFormSheetProps) {
  const [nombre, setNombre] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    if (!nombre.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({ nombre: nombre.trim() });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Sheet
      title="Crear grupo"
      onClose={onClose}
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="filled" icon="check" type="submit" form="new-group-form" loading={submitting}>
            Crear
          </Button>
        </>
      }
    >
      <form id="new-group-form" onSubmit={handleSubmit} style={{ display: "grid", gap: "var(--space-4)" }}>
        <Field label="Nombre del grupo" htmlFor="group-nombre">
          <input
            id="group-nombre"
            className="gp-field__control"
            placeholder="Ej: Familia, Viaje..."
            value={nombre}
            onChange={(event) => setNombre(event.target.value)}
            required
            autoFocus
          />
        </Field>
        <p style={{ color: "var(--ink-muted)", fontSize: 13, margin: 0 }}>
          Puedes agregar a otras personas desde la sección &quot;Hoy&quot; del grupo.
        </p>
      </form>
    </Sheet>
  );
}
