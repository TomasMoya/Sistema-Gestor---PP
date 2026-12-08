import type { Metadata } from "next";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = {
  title: "Recuperar contraseña",
};

export default function RecuperarContrasenaPage() {
  return (
    <div className="gp" style={{ minHeight: "100dvh", display: "grid", placeItems: "center", background: "var(--surface)" }}>
      <EmptyState icon="lock_reset" text="Próximamente. Mientras tanto, volvé a la pantalla de acceso." />
      <a className="gp-link" href="/bienvenida">
        Volver a Bienvenida
      </a>
    </div>
  );
}
