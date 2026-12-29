"use client";

import { Field } from "./Field";
import { Icon } from "./Icon";
import type { Category } from "@/types/category";

interface CategorySelectProps {
  id: string;
  categories: Category[];
  value: string;
  onChange: (categoryId: string) => void;
  onAdd: () => void;
}

/** Selector de categoría + botón "Agregar", compartido por los formularios de tarea y de evento. */
export function CategorySelect({ id, categories, value, onChange, onAdd }: CategorySelectProps) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr auto", gap: "var(--space-3)" }}>
      <Field label="Categoría" htmlFor={id}>
        <select id={id} className="gp-field__control" value={value} onChange={(event) => onChange(event.target.value)}>
          <option value="">Sin categoría</option>
          {categories.map((option) => (
            <option key={option.id} value={option.id}>
              {option.nombre}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Agregar" htmlFor={`${id}-add`}>
        <button
          id={`${id}-add`}
          type="button"
          className="gp-field__control"
          aria-label="Nueva categoría"
          style={{ display: "flex", alignItems: "center", justifyContent: "center", width: "var(--touch-target)" }}
          onClick={onAdd}
        >
          <Icon name="add" />
        </button>
      </Field>
    </div>
  );
}
