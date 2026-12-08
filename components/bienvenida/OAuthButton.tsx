import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";
import { GOOGLE_G_MARK_SVG } from "./google-g-mark";

interface OAuthButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  provider: "google";
  loading?: boolean;
}

/** Botón de acceso con un proveedor externo, a todo el ancho (§ OAuthButton del handoff). Hoy solo Google. */
export function OAuthButton({ provider, loading, children, className, type = "button", disabled, ...rest }: OAuthButtonProps) {
  return (
    <button
      type={type}
      className={cn("gp-btn", "gp-btn--outlined", "gp-btn--lg", "gp-btn--block", className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <span className="gp-spinner" aria-hidden="true" />
      ) : (
        <>
          {provider === "google" && (
            <span className="brand-google" aria-hidden="true" dangerouslySetInnerHTML={{ __html: GOOGLE_G_MARK_SVG }} />
          )}
          {children}
        </>
      )}
    </button>
  );
}
