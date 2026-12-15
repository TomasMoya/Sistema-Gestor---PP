"use client";

import { useState, type FormEvent } from "react";
import { AuthField } from "@/components/bienvenida/AuthField";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import type { Coins } from "@/lib/coins/coin";
import type { GoalIcon } from "@/lib/types";
import { AmountField } from "./AmountField";
import { GoalIconPicker } from "./GoalIconPicker";
import type { CreateSavingsGoalInput } from "@/lib/repositories/savings-goals-repository";

interface GoalFormSheetProps {
  /** Moneda base del usuario: las metas se crean siempre en ella (sin selector propio, a diferencia de un movimiento). */
  currency: Coins;
  onClose: () => void;
  onSubmit: (input: CreateSavingsGoalInput) => void;
}

/** Hoja (móvil) / modal (escritorio) "Nueva meta" — mismo componente `Sheet` que el resto de la app. */
export function GoalFormSheet({ currency, onClose, onSubmit }: GoalFormSheetProps) {
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [initial, setInitial] = useState("");
  const [targetMonth, setTargetMonth] = useState("");
  const [icon, setIcon] = useState<GoalIcon>("directions_car");
  const [nameError, setNameError] = useState<string | null>(null);
  const [targetError, setTargetError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    const targetValue = parseFloat(target.replace(",", "."));
    const hasNameError = name.trim().length === 0;
    const hasTargetError = !targetValue || targetValue <= 0;
    setNameError(hasNameError ? "Escribe un nombre para la meta." : null);
    setTargetError(hasTargetError ? "Ingresa un monto mayor a 0." : null);
    if (hasNameError || hasTargetError) return;

    const targetAmount = Math.round(targetValue * 100);
    const initialValue = parseFloat(initial.replace(",", "."));
    const initialAmount = initialValue > 0 ? Math.min(Math.round(initialValue * 100), targetAmount) : undefined;

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        icon,
        currency,
        targetAmount,
        targetMonth: targetMonth || undefined,
        initialAmount,
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Sheet
      title="Nueva meta"
      onClose={onClose}
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="filled" icon="check" type="submit" form="new-goal-form" loading={submitting}>
            Crear meta
          </Button>
        </>
      }
    >
      <form id="new-goal-form" onSubmit={handleSubmit} style={{ display: "grid", gap: "var(--space-5)" }}>
        <AuthField
          id="goal-name"
          label="¿Para qué ahorras?"
          placeholder="Ej.: Comprar un auto"
          value={name}
          onChange={(event) => setName(event.target.value)}
          error={nameError ?? undefined}
          autoFocus
        />
        <AmountField
          id="goal-target"
          label="Monto necesario"
          currency={currency}
          value={target}
          onChange={setTarget}
          placeholder="10.000"
          error={targetError ?? undefined}
        />
        <AmountField
          id="goal-initial"
          label="Ya tengo ahorrado (opcional)"
          currency={currency}
          value={initial}
          onChange={setInitial}
          placeholder="0"
        />
        <AuthField
          id="goal-month"
          label="Fecha objetivo (opcional)"
          type="month"
          icon="event"
          value={targetMonth}
          onChange={(event) => setTargetMonth(event.target.value)}
        />
        <GoalIconPicker value={icon} onChange={setIcon} />
      </form>
    </Sheet>
  );
}
