import { cn } from "@/lib/cn";

/** Marca de la app: monograma "HO" + nombre "Hoy" (Fraunces). Sin `href`, se renderiza como marca estática (p. ej. en Bienvenida, antes de que haya un "inicio" al que volver). */
export function Logo({ href, className }: { href?: string; className?: string }) {
  const content = (
    <>
      <span className="gp-logo__mark" aria-hidden="true">
        HO
      </span>
      <span className="gp-logo__name">Hoy</span>
    </>
  );

  if (href) {
    return (
      <a className={cn("gp-logo", className)} href={href} aria-label="Hoy, inicio">
        {content}
      </a>
    );
  }

  return (
    <span className={cn("gp-logo", className)} role="img" aria-label="Hoy">
      {content}
    </span>
  );
}
