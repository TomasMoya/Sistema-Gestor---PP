"use client";

import { useState, type FormEvent } from "react";
import { ChecklistDraftField } from "@/components/checklist/ChecklistDraftField";
import { LocationField } from "@/components/mapa/LocationField";
import { Button } from "@/components/ui/Button";
import { CategoryFormSheet } from "@/components/ui/CategoryFormSheet";
import { CategorySelect } from "@/components/ui/CategorySelect";
import { Field } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import { fromLocationDraft, isDraftIncomplete, toLocationDraft } from "@/lib/mapa/location-draft";
import type { CreateCalendarEventInput } from "@/lib/repositories/calendar-events-repository";
import type { CreateCategoryInput } from "@/lib/repositories/categories-repository";
import type { CalendarEventEntry } from "@/lib/types";
import type { Category } from "@/types/category";

/** Precarga la hoja de edición con los valores actuales del evento. */
export function eventToFormInitial(event: CalendarEventEntry): CreateCalendarEventInput {
  return {
    title: event.title,
    description: event.description,
    date: event.date,
    category: event.category?.id,
    location: event.location,
  };
}

interface EventFormSheetProps {
  categories: Category[];
  /** Si se pasa, la hoja abre en modo edición precargada con estos valores. */
  initial?: CreateCalendarEventInput;
  /** Fecha precargada al crear (sin ella arranca vacía, p. ej. desde Mapa). Se ignora al editar. */
  defaultDate?: string;
  onClose: () => void;
  onSubmit: (input: CreateCalendarEventInput) => void;
  onCreateCategory: (input: CreateCategoryInput) => Promise<Category>;
}

/**
 * Hoja (móvil) / diálogo (escritorio) para crear o editar un evento. Con fecha aparece en Calendario,
 * con ubicación en Mapa, y con ambas en los dos: por eso exige al menos una.
 */
export function EventFormSheet({ categories, initial, defaultDate, onClose, onSubmit, onCreateCategory }: EventFormSheetProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [date, setDate] = useState(initial ? (initial.date ?? "") : (defaultDate ?? ""));
  const [category, setCategory] = useState(initial?.category ?? "");
  const [location, setLocation] = useState(() => toLocationDraft(initial?.location));
  const [locationError, setLocationError] = useState<string>();
  const [missingBoth, setMissingBoth] = useState(false);
  const [checklist, setChecklist] = useState<string[]>([]);
  const [addingCategory, setAddingCategory] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleCreateCategory(input: CreateCategoryInput) {
    const created = await onCreateCategory(input);
    setCategory(created.id);
    setAddingCategory(false);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    if (!title.trim()) return;
    if (isDraftIncomplete(location)) {
      setLocationError("Elegí un resultado de la búsqueda o marcá el punto en el mapa.");
      return;
    }
    if (!date && !location.point) {
      setMissingBoth(true);
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || undefined,
        date: date || undefined,
        category: category || undefined,
        location: fromLocationDraft(location),
        checklist: initial ? undefined : checklist,
      });
    } finally {
      setSubmitting(false);
    }
  }

  if (addingCategory) {
    return (
      <CategoryFormSheet
        showTipo={false}
        usedColors={categories.map((c) => c.color)}
        onClose={() => setAddingCategory(false)}
        onSubmit={handleCreateCategory}
      />
    );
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
        <Field label="Fecha (opcional si hay ubicación)" htmlFor="event-date">
          <input
            id="event-date"
            type="date"
            lang="es-ES"
            className="gp-field__control"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setMissingBoth(false);
            }}
          />
        </Field>
        <CategorySelect
          id="event-category"
          categories={categories}
          value={category}
          onChange={setCategory}
          onAdd={() => setAddingCategory(true)}
        />
        <LocationField
          draft={location}
          onChange={(draft) => {
            setLocation(draft);
            setLocationError(undefined);
            setMissingBoth(false);
          }}
          hint="Si la agregás, vas a ver este evento como un punto en el Mapa. Si también tiene fecha, aparece en el Calendario."
          error={locationError}
        />
        {missingBoth && (
          <p className="gp-location__msg gp-location__msg--error" role="alert">
            Agregá una fecha, una ubicación o ambas: sin ninguna, el evento no aparecería en ningún lado.
          </p>
        )}
        {/* Al editar, la checklist se gestiona desde el botón "Checklist" del detalle. */}
        {!initial && <ChecklistDraftField id="event-checklist" items={checklist} onChange={setChecklist} />}
      </form>
    </Sheet>
  );
}
