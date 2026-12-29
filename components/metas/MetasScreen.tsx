"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useGroupContext } from "@/components/groups/GroupProvider";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Fab } from "@/components/ui/Fab";
import { GroupedList } from "@/components/ui/GroupedList";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { Snackbar } from "@/components/ui/Snackbar";
import { convertTotal, formatCurrency } from "@/lib/format";
import { useBaseCurrency } from "@/lib/hooks/useBaseCurrency";
import { useLatestLoad } from "@/lib/hooks/useLatestLoad";
import { useIsExpanded } from "@/lib/hooks";
import { financeRepository } from "@/lib/repositories/finance-repository";
import { savingsGoalsRepository, type CreateSavingsGoalInput } from "@/lib/repositories/savings-goals-repository";
import type { SavingsGoal } from "@/lib/types";
import { DepositFormSheet } from "./DepositFormSheet";
import { GoalDetailContent } from "./GoalDetailContent";
import { GoalFormSheet } from "./GoalFormSheet";
import { GoalRow } from "./GoalRow";

type SnackbarState = { message: string; actionLabel?: string; onAction?: () => void };

/** Vista "Metas" dentro de Finanzas (lista en móvil con ruta de detalle propia; lista + detalle en dos columnas desde 840px). */
export function MetasScreen() {
  const router = useRouter();
  const isExpanded = useIsExpanded();
  const { currency: baseCurrency } = useBaseCurrency();
  const { activeGroupId } = useGroupContext();

  const [goals, setGoals] = useState<SavingsGoal[] | null>(null);
  const [error, setError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [newGoalOpen, setNewGoalOpen] = useState(false);
  const [depositTarget, setDepositTarget] = useState<SavingsGoal | null>(null);
  const [snackbar, setSnackbar] = useState<SnackbarState | null>(null);
  const [totals, setTotals] = useState<{ saved: number; target: number } | null>(null);

  const startLoad = useLatestLoad();

  const load = useCallback(async () => {
    const isLatest = startLoad();
    setError(false);
    setGoals(null);
    try {
      const data = await savingsGoalsRepository.listGoals();
      if (isLatest()) setGoals(data);
    } catch {
      if (isLatest()) setError(true);
    }
  }, [startLoad]);

  useEffect(() => {
    // `activeGroupId` fuerza la recarga al cambiar de contexto en el switcher de navegación
    // (`apiFetch` ya scopea la llamada sola).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load, activeGroupId]);

  // Al entrar en escritorio con metas ya cargadas (o al agrandar la ventana), selecciona la
  // primera si todavía no hay ninguna (§3.1 del handoff: "al cargar, la primera meta está seleccionada").
  useEffect(() => {
    if (!isExpanded || !goals || goals.length === 0) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedId((id) => id ?? goals[0].id);
  }, [isExpanded, goals]);

  useEffect(() => {
    if (!goals) return;
    if (goals.length === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTotals({ saved: 0, target: 0 });
      return;
    }
    Promise.all([
      convertTotal(goals.map((g) => ({ amount: g.savedAmount, currency: g.currency })), baseCurrency),
      convertTotal(goals.map((g) => ({ amount: g.targetAmount, currency: g.currency })), baseCurrency),
    ]).then(([saved, target]) => setTotals({ saved, target }));
  }, [goals, baseCurrency]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (newGoalOpen || depositTarget) return;
      const target = event.target as HTMLElement;
      const isTyping = ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) || target.isContentEditable;
      if (isTyping) return;
      if (event.key === "n" || event.key === "N") {
        event.preventDefault();
        setNewGoalOpen(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [newGoalOpen, depositTarget]);

  const selectedGoal = useMemo(() => goals?.find((g) => g.id === selectedId) ?? null, [goals, selectedId]);

  // En escritorio, el detalle completo (con depósitos) se carga aparte al seleccionar una meta.
  const [detail, setDetail] = useState<SavingsGoal | null>(null);
  const selectedIdRef = useRef(selectedId);
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);
  const startDetailLoad = useLatestLoad();
  const loadDetail = useCallback(
    async (id: string) => {
      const isLatest = startDetailLoad();
      const found = await savingsGoalsRepository.getGoal(id);
      if (isLatest()) setDetail(found);
    },
    [startDetailLoad],
  );
  // Mientras llega el detalle se usa la meta de la lista, nunca el detalle de la que estaba antes:
  // "Depositar" actúa sobre la meta que se muestra.
  const shownGoal = selectedGoal && detail?.id === selectedGoal.id ? detail : selectedGoal;
  useEffect(() => {
    if (!isExpanded || !selectedId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setDetail(null);
      return;
    }
    loadDetail(selectedId);
  }, [isExpanded, selectedId, loadDetail]);

  function handleOpen(goal: SavingsGoal) {
    if (isExpanded) setSelectedId(goal.id);
    else router.push(`/finanzas/metas/${goal.id}`);
  }

  async function handleCreateGoal(input: CreateSavingsGoalInput) {
    const created = await savingsGoalsRepository.createGoal(input);
    setGoals((prev) => (prev ? [...prev, created] : [created]));
    setSelectedId(created.id);
    setNewGoalOpen(false);
    setSnackbar({ message: `Creaste la meta "${created.name}".` });
  }

  async function handleDeposit(amount: number) {
    if (!depositTarget) return;
    const { goal: updated, depositId } = await savingsGoalsRepository.createDeposit(depositTarget.id, amount);
    setGoals((prev) => (prev ? prev.map((g) => (g.id === updated.id ? updated : g)) : prev));
    if (selectedId === updated.id) loadDetail(updated.id);
    setDepositTarget(null);
    setSnackbar({
      message: `Depositaste ${formatCurrency(amount, depositTarget.currency)} en "${depositTarget.name}".`,
      actionLabel: "Deshacer",
      onAction: async () => {
        await financeRepository.deleteMovement(depositId);
        load();
        // Con el valor actual: entre el depósito y "Deshacer" se pudo haber elegido otra meta.
        if (selectedIdRef.current === updated.id) loadDetail(updated.id);
      },
    });
  }

  const loaded = goals !== null;

  return (
    <>
      {error && <ErrorState onRetry={load} />}
      {!error && !loaded && <Skeleton variant="card" count={1} />}

      {!error && loaded && (
        <div className="gp-cols gp-cols--wide">
          <div style={{ display: "grid", gap: "var(--space-4)", alignContent: "start" }}>
            <section className="gp-card gp-summary" aria-label="Ahorrado en metas">
              <div className="gp-summary__hero">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="gp-summary__label">Ahorrado en metas</span>
                  <Button variant="filled" icon="add" className="gp-desk-only" onClick={() => setNewGoalOpen(true)}>
                    Nueva meta
                  </Button>
                </div>
                <span className="gp-summary__value gp-num">{formatCurrency(totals?.saved ?? 0, baseCurrency)}</span>
                <span className="gp-section__meta">
                  de {formatCurrency(totals?.target ?? 0, baseCurrency)} en {goals.length} {goals.length === 1 ? "meta" : "metas"}
                </span>
              </div>
            </section>

            <section className="gp-section">
              <SectionHeader title="Tus metas" />
              {goals.length === 0 ? (
                <EmptyState icon="savings" text="Todavía no tienes metas. Crea una." actionLabel="Nueva meta" onAction={() => setNewGoalOpen(true)} />
              ) : (
                <GroupedList aria-label="Tus metas">
                  {goals.map((goal) => (
                    <GoalRow key={goal.id} goal={goal} selected={isExpanded && goal.id === selectedId} onOpen={() => handleOpen(goal)} />
                  ))}
                </GroupedList>
              )}
            </section>
          </div>

          <aside className="gp-card gp-desk-only" aria-label="Detalle de la meta">
            <div className="gp-detail">
              {shownGoal ? (
                <GoalDetailContent goal={shownGoal} onDeposit={() => setDepositTarget(shownGoal)} />
              ) : (
                <p className="gp-item__meta">Selecciona una meta para ver el detalle.</p>
              )}
            </div>
          </aside>
        </div>
      )}

      <Fab icon="add" ariaLabel="Nueva meta" className="gp-screen__fab" onClick={() => setNewGoalOpen(true)} />

      {newGoalOpen && <GoalFormSheet currency={baseCurrency} onClose={() => setNewGoalOpen(false)} onSubmit={handleCreateGoal} />}

      {depositTarget && (
        <DepositFormSheet goal={depositTarget} onClose={() => setDepositTarget(null)} onSubmit={handleDeposit} />
      )}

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
