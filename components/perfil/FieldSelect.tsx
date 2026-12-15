import { forwardRef, type ReactNode, type SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";

interface FieldSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  hintId?: string;
  /** Selector de código de país: más angosto, menos relleno a la derecha. */
  compact?: boolean;
  children: ReactNode;
}

/**
 * Select con apariencia propia (ícono `expand_more`, sin flecha nativa) y el mismo patrón de
 * etiqueta/error/ayuda que `AuthField`, para los campos de Completar perfil (§4-5 del handoff).
 */
export const FieldSelect = forwardRef<HTMLSelectElement, FieldSelectProps>(function FieldSelect(
  { id, label, error, hint, hintId, compact, className, children, value, ...rest },
  ref,
) {
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [errorId, hint ? hintId : undefined].filter(Boolean).join(" ") || undefined;
  const isEmpty = value === "";

  return (
    <div
      className={cn(
        "gp-field",
        "gp-select-field",
        error && "is-error",
        isEmpty && "gp-select-field--empty",
        compact && "gp-select-field--compact",
        className,
      )}
    >
      <label className="gp-field__label" htmlFor={id}>
        {label}
      </label>
      <div className="gp-select-field__box">
        <select ref={ref} id={id} value={value} aria-invalid={!!error} aria-describedby={describedBy} {...rest}>
          {children}
        </select>
        <Icon name="expand_more" className="gp-select-field__chevron" />
      </div>
      {error && (
        <p className="gp-field__error" id={errorId}>
          <Icon name="error" />
          {error}
        </p>
      )}
      {hint && (
        <p className="gp-field__hint" id={hintId}>
          {hint}
        </p>
      )}
    </div>
  );
});
