"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Sheet } from "@/components/ui/Sheet";
import { formatCurrency, formatPercent } from "@/lib/format";
import type { SavingsGoal } from "@/lib/types";
import { AmountField } from "./AmountField";
import { GoalProgressPreview } from "./GoalProgressBar";
import { QuickAmountChips } from "./QuickAmountChips";

interface DepositFormSheetProps {
  goal: SavingsGoal;
  onClose: () => void;
  onSubmit: (amount: number) => void;
}

/** Hoja "Depositar" — monto, chips rápidos y previsualización de cómo queda la meta. */
export function DepositFormSheet({ goal, onClose, onSubmit }: DepositFormSheetProps) {
  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
  const [amountInput, setAmountInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const amountValue = parseFloat(amountInput.replace(",", "."));
  const amount = Number.isFinite(amountValue) && amountValue > 0 ? Math.round(amountValue * 100) : 0;
  const applied = Math.min(amount, remaining);
  const currentPct = goal.targetAmount > 0 ? goal.savedAmount / goal.targetAmount : 0;
  const increasePct = goal.targetAmount > 0 ? applied / goal.targetAmount : 0;
  const newPct = Math.min(1, currentPct + increasePct);
  const completes = applied >= remaining && applied > 0;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    if (amount <= 0) {
      setError("Ingresa un monto mayor a 0.");
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(amount);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Sheet
      title={`Depositar en "${goal.name}"`}
      onClose={onClose}
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="filled" icon="check" type="submit" form="deposit-form" loading={submitting}>
            Depositar
          </Button>
        </>
      }
    >
      <form id="deposit-form" onSubmit={handleSubmit} style={{ display: "grid", gap: "var(--space-4)" }}>
        <p className="gp-item__meta">Te faltan {formatCurrency(remaining, goal.currency)} para la meta.</p>

        <AmountField
          id="deposit-amount"
          label="Monto a depositar"
          currency={goal.currency}
          value={amountInput}
          onChange={(value) => {
            setAmountInput(value);
            setError(null);
          }}
          error={error ?? undefined}
          autoFocus
        />

        <QuickAmountChips remaining={remaining} currency={goal.currency} value={amount} onSelect={(value) => setAmountInput((value / 100).toString())} />

        <div className="gp-goal-preview">
          <span className="gp-summary__label">Así queda tu meta</span>
          <div className="gp-goal-preview__row">
            <span className="figure-md gp-num">{formatCurrency(goal.savedAmount + applied, goal.currency)}</span>
            <span className="gp-item__meta gp-num">
              {formatPercent(currentPct)} → {formatPercent(newPct)}
            </span>
          </div>
          <GoalProgressPreview current={currentPct} increase={increasePct} label="Así queda el progreso de la meta" />
          {completes && (
            <p className="gp-goal-preview__done">
              <Icon name="check_circle" style={{ color: "var(--success)" }} />
              Con este depósito completas la meta.
            </p>
          )}
        </div>
      </form>
    </Sheet>
  );
}
