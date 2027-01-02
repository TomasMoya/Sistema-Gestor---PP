"use client";

import { useState, type FormEvent } from "react";
import { ChecklistDraftField } from "@/components/checklist/ChecklistDraftField";
import { LocationField } from "@/components/mapa/LocationField";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { CategoryFormSheet } from "@/components/ui/CategoryFormSheet";
import { CategorySelect } from "@/components/ui/CategorySelect";
import { Sheet } from "@/components/ui/Sheet";
import { fromLocationDraft, isDraftIncomplete, toLocationDraft } from "@/lib/mapa/location-draft";
import { PRIORITY_TAG } from "@/lib/priority";
import type { CreateCategoryInput } from "@/lib/repositories/categories-repository";
import type { GeoLocation, Priority, Task } from "@/lib/types";
import type { Category } from "@/types/category";

export interface TaskFormInput {
  title: string;
  dueDate?: string;
  priority: Priority;
  category?: string;
  amount?: number;
  location?: GeoLocation;
  /** Solo al crear: ítems de checklist que se guardan junto con la tarea. */
  checklist?: string[];
}

/** Precarga la hoja de edición con los valores actuales de la tarea. */
export function taskToFormInitial(task: Task): TaskFormInput {
  return {
    title: task.title,
    dueDate: task.dueDate,
    priority: task.priority,
    category: task.category?.id,
    amount: task.amount,
    location: task.location,
  };
}

interface TaskFormSheetProps {
  categories: Category[];
  /** Si se pasa, la hoja abre en modo edición precargada con estos valores. */
  initial?: TaskFormInput;
  /** Fecha precargada al crear (p. ej. el día seleccionado en Calendario). Se ignora al editar. */
  defaultDate?: string;
  onClose: () => void;
  onSubmit: (input: TaskFormInput) => void;
  onCreateCategory: (input: CreateCategoryInput) => Promise<Category>;
}

const PRIORITIES: Priority[] = ["high", "medium", "low"];

/** Hoja inferior (móvil) / diálogo (escritorio) para crear o editar una tarea. Prioridad Media por defecto. */
export function TaskFormSheet({ categories, initial, defaultDate, onClose, onSubmit, onCreateCategory }: TaskFormSheetProps) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [dueDate, setDueDate] = useState(initial ? (initial.dueDate ?? "") : (defaultDate ?? ""));
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? "medium");
  const [category, setCategory] = useState(initial?.category ?? "");
  const [amount, setAmount] = useState(initial?.amount != null ? (initial.amount / 100).toString().replace(".", ",") : "");
  const [location, setLocation] = useState(() => toLocationDraft(initial?.location));
  const [locationError, setLocationError] = useState<string>();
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
    setSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        dueDate: dueDate || undefined,
        priority,
        category: category || undefined,
        amount: amount ? Math.round(parseFloat(amount.replace(",", ".")) * 100) : undefined,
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
      title={initial ? "Editar tarea" : "Nueva tarea"}
      onClose={onClose}
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="filled" icon="check" type="submit" form="new-task-form" loading={submitting}>
            Guardar
          </Button>
        </>
      }
    >
      <form id="new-task-form" onSubmit={handleSubmit} style={{ display: "grid", gap: "var(--space-4)" }}>
        <Field label="Título" htmlFor="task-title">
          <input
            id="task-title"
            className="gp-field__control"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            autoFocus
          />
        </Field>
        <Field label="Fecha" htmlFor="task-date">
          <input id="task-date" type="date" lang="es-ES" className="gp-field__control" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
        </Field>
        <Field label="Prioridad" htmlFor="task-priority">
          <div className="gp-segmented" role="radiogroup" aria-label="Prioridad" id="task-priority">
            {PRIORITIES.map((value) => (
              <button key={value} type="button" role="radio" aria-checked={priority === value} onClick={() => setPriority(value)}>
                {PRIORITY_TAG[value].label}
              </button>
            ))}
          </div>
        </Field>
        <CategorySelect
          id="task-category"
          categories={categories}
          value={category}
          onChange={setCategory}
          onAdd={() => setAddingCategory(true)}
        />
        <Field label="Importe (opcional)" htmlFor="task-amount">
          <input
            id="task-amount"
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            className="gp-field__control"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="0,00"
          />
        </Field>
        <LocationField
          draft={location}
          onChange={(draft) => {
            setLocation(draft);
            setLocationError(undefined);
          }}
          hint="Si la agregás, vas a ver esta tarea como un punto en el Mapa."
          error={locationError}
        />
        {/* Al editar, la checklist se gestiona desde el botón "Checklist" del detalle. */}
        {!initial && <ChecklistDraftField id="task-checklist" items={checklist} onChange={setChecklist} />}
      </form>
    </Sheet>
  );
}
