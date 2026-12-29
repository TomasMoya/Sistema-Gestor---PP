import { formatCurrency, formatPercent } from "@/lib/format";
import { isHexColor, readableOn } from "@/lib/color";
import { cn } from "@/lib/cn";
import type { Coins } from "@/lib/coins/coin";
import { Icon } from "./Icon";
import { ProgressBar } from "./ProgressBar";

interface CategoryRowProps {
  name: string;
  icon: string;
  colorVar: string; // "#a04a2c" o "var(--primary)"
  amount: number;
  /** Moneda en la que ya viene convertido `amount` (moneda base del usuario). */
  currency: Coins;
  share: number; // 0–1
  onClick?: () => void;
}

export function CategoryRow({ name, icon, colorVar, amount, currency, share, onClick }: CategoryRowProps) {
  return (
    <li className={cn("gp-item", onClick && "gp-item--link")} onClick={onClick}>
      <span className="gp-item__lead gp-cat__lead" style={{ background: colorVar, color: isHexColor(colorVar) ? readableOn(colorVar) : undefined }}>
        <Icon name={icon} />
      </span>
      <div className="gp-item__body">
        <div className="gp-item__title">{name}</div>
        <ProgressBar thin value={share} color={colorVar} label={`${name}: ${formatPercent(share)} del gasto del mes`} className="gp-cat__bar" />
      </div>
      <div className="gp-item__trail">
        <div>
          <div className="gp-cat__amount gp-num">{formatCurrency(amount, currency)}</div>
          <div className="gp-cat__pct gp-num">{formatPercent(share)}</div>
        </div>
      </div>
    </li>
  );
}
