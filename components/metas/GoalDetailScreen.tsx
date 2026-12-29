"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AppBar } from "@/components/ui/AppBar";
import { ErrorState } from "@/components/ui/ErrorState";
import { IconButton } from "@/components/ui/IconButton";
import { Skeleton } from "@/components/ui/Skeleton";
import { Snackbar } from "@/components/ui/Snackbar";
import { formatCurrency } from "@/lib/format";
import { useLatestLoad } from "@/lib/hooks/useLatestLoad";
import { financeRepository } from "@/lib/repositories/finance-repository";
import { savingsGoalsRepository } from "@/lib/repositories/savings-goals-repository";
import type { SavingsGoal } from "@/lib/types";
import { DepositFormSheet } from "./DepositFormSheet";
import { GoalDetailContent } from "./GoalDetailContent";

/** Pantalla de detalle de una meta en < 840px (ruta propia, igual que `/tareas/[id]`). */
export function GoalDetailScreen({ id }: { id: string }) {
  const router = useRouter();
  const [goal, setGoal] = useState<SavingsGoal | null | undefined>(undefined);
  const [error, setError] = useState(false);
  const [depositOpen, setDepositOpen] = useState(false);
  const [snackbar, setSnackbar] = useState<{ message: string; actionLabel?: string; onAction?: () => void } | null>(null);

  const startLoad = useLatestLoad();

  const load = useCallback(async () => {
    const isLatest = startLoad();
    setError(false);
    setGoal(undefined);
    try {
      const found = await savingsGoalsRepository.getGoal(id);
      if (isLatest()) setGoal(found);
    } catch {
      if (isLatest()) setError(true);
    }
  }, [id, startLoad]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  async function handleDeposit(amount: number) {
    if (!goal) return;
    const { depositId } = await savingsGoalsRepository.createDeposit(goal.id, amount);
    const refreshed = await savingsGoalsRepository.getGoal(goal.id);
    setGoal(refreshed);
    setDepositOpen(false);
    setSnackbar({
      message: `Depositaste ${formatCurrency(amount, goal.currency)} en "${goal.name}".`,
      actionLabel: "Deshacer",
      onAction: async () => {
        await financeRepository.deleteMovement(depositId);
        load();
      },
    });
  }

  return (
    <>
      <AppBar overline="Finanzas" title={goal?.name ?? "Meta"}>
        <IconButton icon="arrow_back" ariaLabel="Volver a Metas" onClick={() => router.back()} />
      </AppBar>

      {error && <ErrorState onRetry={load} />}
      {!error && goal === undefined && <Skeleton variant="card" count={1} />}
      {!error && goal === null && <p className="gp-item__meta">No se encontró la meta.</p>}
      {!error && goal && (
        <div className="gp-card gp-detail">
          <GoalDetailContent goal={goal} onDeposit={() => setDepositOpen(true)} />
        </div>
      )}

      {depositOpen && goal && <DepositFormSheet goal={goal} onClose={() => setDepositOpen(false)} onSubmit={handleDeposit} />}

      {snackbar && (
        <Snackbar
          key={snackbar.message}
          message={snackbar.message}
          actionLabel={snackbar.actionLabel}
          onAction={snackbar.onAction}
          onClose={() => setSnackbar(null)}
        />
      )}
    </>
  );
}
