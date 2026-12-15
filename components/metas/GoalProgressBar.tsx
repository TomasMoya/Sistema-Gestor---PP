import { ProgressBar } from "@/components/ui/ProgressBar";

interface GoalProgressBarProps {
  /** 0–1. */
  value: number;
  achieved: boolean;
  label: string;
  thin?: boolean;
}

/** Barra de progreso de una meta: `primary` en curso, `success` (color por defecto de `ProgressBar`) si está lograda. */
export function GoalProgressBar({ value, achieved, label, thin }: GoalProgressBarProps) {
  return <ProgressBar value={value} thin={thin} label={label} color={achieved ? undefined : "var(--primary)"} />;
}

interface GoalProgressPreviewProps {
  /** 0–1, porcentaje ya ahorrado antes del depósito. */
  current: number;
  /** 0–1, aumento que agrega este depósito (ya recortado a lo que falte). */
  increase: number;
  label: string;
}

/** Variante "preview" de la hoja Depositar: dos segmentos (ya ahorrado / este depósito) sobre una pista clara, con leyenda. */
export function GoalProgressPreview({ current, increase, label }: GoalProgressPreviewProps) {
  const currentPct = Math.max(0, Math.min(current, 1)) * 100;
  const increasePct = Math.max(0, Math.min(current + increase, 1)) * 100 - currentPct;

  return (
    <div>
      <div className="gp-goalbar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(currentPct + increasePct)} aria-label={label}>
        <div className="gp-goalbar__seg gp-goalbar__seg--current" style={{ width: `${currentPct}%` }} />
        <div className="gp-goalbar__seg gp-goalbar__seg--increase" style={{ width: `${increasePct}%` }} />
      </div>
      <div className="gp-goalbar__legend" aria-hidden="true">
        <span className="gp-goalbar__legend-dot gp-goalbar__legend-dot--current" />
        Ya ahorrado
        <span className="gp-goalbar__legend-dot gp-goalbar__legend-dot--increase" />
        Este depósito
      </div>
    </div>
  );
}
