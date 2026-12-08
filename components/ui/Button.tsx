import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant: "filled" | "tonal" | "outlined" | "text";
  icon?: string;
  loading?: boolean;
}

/** Píldora de 40px de alto (área táctil 48). Un solo `filled` por vista. */
export function Button({ variant, icon, loading, children, className, type = "button", disabled, ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cn("gp-btn", `gp-btn--${variant}`, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <span className="gp-spinner" aria-hidden="true" />
      ) : (
        <>
          {icon && <Icon name={icon} />}
          {children}
        </>
      )}
    </button>
  );
}
