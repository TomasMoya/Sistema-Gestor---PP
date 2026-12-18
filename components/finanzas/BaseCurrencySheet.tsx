"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";
import { COIN_OPTIONS, type Coins } from "@/lib/coins/coin";

interface BaseCurrencySheetProps {
  currency: Coins;
  onClose: () => void;
  onSubmit: (currency: Coins) => void;
}

/** Elegir la moneda base de Finanzas: se guarda en el perfil (`user_data.moneda`), igual que desde "Completa tu perfil". */
export function BaseCurrencySheet({ currency, onClose, onSubmit }: BaseCurrencySheetProps) {
  const [selected, setSelected] = useState<Coins>(currency);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      await onSubmit(selected);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Sheet
      title="Moneda base"
      onClose={onClose}
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="filled" icon="check" type="submit" form="base-currency-form" loading={submitting}>
            Guardar
          </Button>
        </>
      }
    >
      <form id="base-currency-form" onSubmit={handleSubmit} style={{ display: "grid", gap: "var(--space-4)" }}>
        <Field label="Moneda" htmlFor="base-currency">
          <select
            id="base-currency"
            className="gp-field__control"
            value={selected}
            onChange={(event) => setSelected(event.target.value as Coins)}
          >
            {COIN_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </Field>
        <p style={{ color: "var(--ink-muted)", fontSize: 13, margin: 0 }}>
          Esta va a ser tu moneda base en toda la app a partir de ahora, hasta que la cambies de nuevo.
        </p>
      </form>
    </Sheet>
  );
}
