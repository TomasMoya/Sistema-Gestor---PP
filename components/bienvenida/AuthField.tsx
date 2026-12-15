import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string;
  label: string;
  icon?: string;
  error?: string;
  topRight?: ReactNode;
  trailing?: ReactNode;
}

/** Campo de texto con etiqueta visible, icono y error visual (§ TextField del handoff de Bienvenida). */
export const AuthField = forwardRef<HTMLInputElement, AuthFieldProps>(function AuthField(
  { id, label, icon, error, topRight, trailing, className, ...rest },
  ref,
) {
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className={cn("gp-field", error && "is-error", className)}>
      {topRight ? (
        <div className="gp-field__top">
          <label className="gp-field__label" htmlFor={id}>
            {label}
          </label>
          {topRight}
        </div>
      ) : (
        <label className="gp-field__label" htmlFor={id}>
          {label}
        </label>
      )}
      <div className="gp-field__box">
        {icon && <Icon name={icon} />}
        <input ref={ref} id={id} aria-invalid={!!error} aria-describedby={errorId} {...rest} />
        {trailing}
      </div>
      {error && (
        <p className="gp-field__error" id={errorId}>
          <Icon name="error" />
          {error}
        </p>
      )}
    </div>
  );
});
