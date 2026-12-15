import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";
import type { Coins } from "@/lib/coins/coin";

interface AmountFieldProps {
  id: string;
  label: string;
  currency: Coins;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string;
  autoFocus?: boolean;
}

/** Campo de importe con la moneda como prefijo dentro del recuadro (`.gp-field__box`, ya global). */
export function AmountField({ id, label, currency, value, onChange, placeholder, error, autoFocus }: AmountFieldProps) {
  return (
    <div className={cn("gp-field", error && "is-error")}>
      <label className="gp-field__label" htmlFor={id}>
        {label}
      </label>
      <div className="gp-field__box">
        <span className="gp-amount-prefix">{currency}</span>
        <input
          id={id}
          type="number"
          inputMode="decimal"
          step="0.01"
          min="0"
          autoFocus={autoFocus}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
        />
      </div>
      {error && (
        <p className="gp-field__error">
          <Icon name="error" />
          {error}
        </p>
      )}
    </div>
  );
}
