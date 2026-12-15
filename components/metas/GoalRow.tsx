import { Icon } from "@/components/ui/Icon";
import { Tag } from "@/components/ui/Tag";
import { cn } from "@/lib/cn";
import { formatCurrency, formatDayMonth, formatMonthYear, formatPercent, monthKeyToDate } from "@/lib/format";
import type { SavingsGoal } from "@/lib/types";
import { GoalProgressBar } from "./GoalProgressBar";

interface GoalRowProps {
  goal: SavingsGoal;
  selected?: boolean;
  onOpen: () => void;
}

function goalMeta(goal: SavingsGoal): string {
  if (goal.achievedAt) return `Lograda el ${formatDayMonth(goal.achievedAt.slice(0, 10))}`;
  if (goal.targetMonth) return `Para ${formatMonthYear(monthKeyToDate(goal.targetMonth))}`;
  return "Sin fecha objetivo";
}

/** Fila de meta: mosaico de icono, nombre + porcentaje/etiqueta "Lograda", fecha objetivo, barra fina y "X de Y". */
export function GoalRow({ goal, selected, onOpen }: GoalRowProps) {
  const achieved = Boolean(goal.achievedAt);
  const percent = goal.targetAmount > 0 ? Math.min(1, goal.savedAmount / goal.targetAmount) : 0;

  return (
    <li className={cn("gp-item", "gp-item--link", "gp-goal-row")} aria-current={selected ? "true" : undefined} onClick={onOpen}>
      <span className="gp-item__lead">
        <Icon name={goal.icon} />
      </span>
      <div className="gp-item__body">
        <div className="gp-goal-row__top">
          <span className="gp-item__title">{goal.name}</span>
          {achieved ? (
            <Tag variant="achieved" icon="check_circle" label="Lograda" />
          ) : (
            <span className="gp-goal-row__pct gp-num">{formatPercent(percent)}</span>
          )}
        </div>
        <span className="gp-item__meta">{goalMeta(goal)}</span>
        <GoalProgressBar value={percent} achieved={achieved} thin label={`Progreso de ${goal.name}: ${formatPercent(percent)}`} />
        <span className="gp-goal-row__amounts gp-num">
          {formatCurrency(goal.savedAmount, goal.currency)} de {formatCurrency(goal.targetAmount, goal.currency)}
        </span>
      </div>
    </li>
  );
}
