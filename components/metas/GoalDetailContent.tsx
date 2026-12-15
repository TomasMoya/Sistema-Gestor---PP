import { Button } from "@/components/ui/Button";
import { GroupedList } from "@/components/ui/GroupedList";
import { Icon } from "@/components/ui/Icon";
import { formatCurrency, formatDayMonth, formatMonthYear, formatPercent, monthKeyToDate } from "@/lib/format";
import type { SavingsGoal } from "@/lib/types";
import { GoalProgressBar } from "./GoalProgressBar";

interface GoalDetailContentProps {
  goal: SavingsGoal;
  onDeposit: () => void;
}

/** Contenido del detalle de una meta: cabecera, progreso, acción "Depositar" y lista de depósitos. Se usa tanto en la ruta móvil como en la columna de escritorio. */
export function GoalDetailContent({ goal, onDeposit }: GoalDetailContentProps) {
  const achieved = Boolean(goal.achievedAt);
  const percent = goal.targetAmount > 0 ? Math.min(1, goal.savedAmount / goal.targetAmount) : 0;
  const remaining = Math.max(0, goal.targetAmount - goal.savedAmount);
  const deposits = goal.deposits ?? [];

  return (
    <div style={{ display: "grid", gap: "var(--space-6)" }}>
      <div className="gp-detail__head">
        <span className="gp-item__lead" style={{ width: 56, height: 56 }}>
          <Icon name={goal.icon} size="lg" />
        </span>
        <div style={{ flex: 1 }}>
          <h2 className="gp-detail__title">{goal.name}</h2>
          <p className="gp-item__meta">
            {goal.targetMonth ? `Fecha objetivo: ${formatMonthYear(monthKeyToDate(goal.targetMonth))}` : "Sin fecha objetivo"}
          </p>
        </div>
      </div>

      <div className="gp-goal-progress">
        <span className="gp-summary__label">Ahorrado</span>
        <span className="gp-summary__value gp-num">{formatCurrency(goal.savedAmount, goal.currency)}</span>
        <span className="gp-section__meta">de {formatCurrency(goal.targetAmount, goal.currency)}</span>
        <GoalProgressBar value={percent} achieved={achieved} label={`Progreso de ${goal.name}: ${formatPercent(percent)}`} />
        <div className="gp-goal-progress__row">
          <b className="label-lg">{formatPercent(percent)} completado</b>
          <span className="gp-item__meta">{achieved ? "Meta lograda" : `Te faltan ${formatCurrency(remaining, goal.currency)}`}</span>
        </div>
      </div>

      {achieved ? (
        <p className="gp-goal-achieved">
          <Icon name="check_circle" style={{ color: "var(--on-primary-soft)" }} />
          Completaste esta meta. Ya no necesita más depósitos.
        </p>
      ) : (
        <Button variant="filled" icon="add" onClick={onDeposit} style={{ width: "100%" }}>
          Depositar
        </Button>
      )}

      <section className="gp-section">
        <h3 className="title-md" style={{ margin: 0 }}>
          Depósitos
        </h3>
        {deposits.length === 0 ? (
          <div className="gp-goal-empty-deposits">Todavía no hay depósitos en esta meta.</div>
        ) : (
          <GroupedList aria-label="Depósitos">
            {deposits.map((deposit) => (
              <li key={deposit.id} className="gp-item">
                <span className="gp-item__lead">
                  <Icon name="savings" />
                </span>
                <div className="gp-item__body">
                  <div className="gp-item__title">Depósito</div>
                  <div className="gp-item__meta">{formatDayMonth(deposit.date)}</div>
                </div>
                <div className="gp-item__trail">
                  <span className="gp-num" style={{ color: "var(--success)" }}>
                    +{formatCurrency(deposit.amount, goal.currency)}
                  </span>
                </div>
              </li>
            ))}
          </GroupedList>
        )}
      </section>
    </div>
  );
}
