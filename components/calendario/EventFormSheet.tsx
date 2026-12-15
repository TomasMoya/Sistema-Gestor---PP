"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import type { CreateCalendarEventInput } from "@/lib/repositories/calendar-events-repository";

interface EventFormSheetProps {
  /** Si se pasa, la hoja abre en modo edición precargada con estos valores. */
  initial?: CreateCalendarEventInput;
  defaultDate: string;
  onClose: () => void;
  onSubmit: (input: CreateCalendarEventInput) => void;
}

/** Hoja (móvil) / diálogo (escritorio) para crear o editar un evento del calendario: título, descripción opcional y fecha. */
export function EventFormSheet({ initial, defaultDate, onClose, onSubmit }: EventFormSheetProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [date, setDate] = useState(initial?.date ?? defaultDate);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    if (!title.trim() || !date) return;
    setSubmitting(true);
    try {
      await onSubmit({ title: title.trim(), description: description.trim() || undefined, date });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Sheet
      title={initial ? "Editar evento" : "Nuevo evento"}
      onClose={onClose}
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="filled" icon="check" type="submit" form="new-event-form" loading={submitting}>
            Guardar
          </Button>
        </>
      }
    >
      <form id="new-event-form" onSubmit={handleSubmit} style={{ display: "grid", gap: "var(--space-4)" }}>
        <Field label="Título" htmlFor="event-title">
          <input
            id="event-title"
            className="gp-field__control"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            autoFocus
          />
        </Field>
        <Field label="Descripción (opcional)" htmlFor="event-description">
          <textarea
            id="event-description"
            className="gp-field__control"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </Field>
        <Field label="Fecha" htmlFor="event-date">
          <input
            id="event-date"
            type="date"
            lang="es-ES"
            className="gp-field__control"
            value={date}
            onChange={(event) => setDate(event.target.value)}
            required
          />
        </Field>
      </form>
    </Sheet>
  );
}
