import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = {
  title: "Términos de servicio",
};

export default function TerminosPage() {
  return (
    <div className="gp" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "var(--surface)" }}>
      <EmptyState icon="description" text="Próximamente. Mientras tanto, volvé a la pantalla de acceso." />
      <a className="gp-link" href="/bienvenida">
        Volver a Bienvenida
      </a>
    </div>
  );
}
