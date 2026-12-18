"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Logo } from "@/components/ui/Logo";
import { Skeleton } from "@/components/ui/Skeleton";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { groupInvitationsRepository, type InvitationInfo } from "@/lib/repositories/group-invitations-repository";

interface InvitationScreenProps {
  token: string;
}

/** Pantalla pública (sin AppShell) a la que lleva el link del mail de invitación: aceptar o rechazar un grupo. */
export function InvitationScreen({ token }: InvitationScreenProps) {
  const [invitation, setInvitation] = useState<InvitationInfo | null | undefined>(undefined);
  const [userEmail, setUserEmail] = useState<string | null | undefined>(undefined);
  const [responding, setResponding] = useState(false);
  const [result, setResult] = useState<"accept" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    groupInvitationsRepository.getInvitation(token).then(setInvitation);
    const supabase = getSupabaseBrowserClient();
    supabase.auth.getSession().then(({ data }) => setUserEmail(data.session?.user.email ?? null));
  }, [token]);

  async function respond(action: "accept" | "reject") {
    setResponding(true);
    setError(null);
    try {
      await groupInvitationsRepository.respond(token, action);
      setResult(action);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo responder la invitación");
    } finally {
      setResponding(false);
    }
  }

  const loading = invitation === undefined || userEmail === undefined;
  const emailMatches = invitation && userEmail && userEmail.toLowerCase() === invitation.invited_email.toLowerCase();

  return (
    <div style={{ minHeight: "100dvh", display: "grid", placeItems: "center", padding: "var(--space-6)" }}>
      <div className="gp-card" style={{ maxWidth: 420, width: "100%", padding: "var(--space-6)", display: "grid", gap: "var(--space-5)" }}>
        <Logo />

        {loading && <Skeleton count={2} />}

        {!loading && invitation === null && (
          <p className="gp-item__meta">Esta invitación no existe o ya no está disponible.</p>
        )}

        {!loading && invitation && !result && invitation.status !== "pending" && (
          <p className="gp-item__meta">
            Esta invitación ya fue {invitation.status === "accepted" ? "aceptada" : "rechazada"}.
          </p>
        )}

        {!loading && invitation && !result && invitation.status === "pending" && (
          <>
            <div>
              <h1 className="gp-detail__title">Invitación a &quot;{invitation.group_nombre}&quot;</h1>
              <p className="gp-item__meta">Te invitaron a este grupo de gestión con el correo {invitation.invited_email}.</p>
            </div>

            {userEmail === null && (
              <div style={{ display: "grid", gap: "var(--space-3)" }}>
                <p className="gp-item__meta">Iniciá sesión con ese correo para responder la invitación.</p>
                <div className="gp-actions">
                  <Link href="/bienvenida" className="gp-btn gp-btn--filled">
                    Iniciar sesión
                  </Link>
                  <Link href="/registro" className="gp-btn gp-btn--outlined">
                    Crear cuenta
                  </Link>
                </div>
              </div>
            )}

            {userEmail !== null && !emailMatches && (
              <p style={{ color: "var(--danger)" }}>
                Iniciaste sesión como {userEmail}, pero esta invitación es para {invitation.invited_email}.
              </p>
            )}

            {emailMatches && (
              <div className="gp-actions">
                <Button variant="filled" icon="check" onClick={() => respond("accept")} loading={responding}>
                  Aceptar
                </Button>
                <Button variant="outlined" icon="close" onClick={() => respond("reject")} loading={responding}>
                  Rechazar
                </Button>
              </div>
            )}

            {error && (
              <p style={{ color: "var(--danger)", fontSize: 13 }} role="alert">
                {error}
              </p>
            )}
          </>
        )}

        {result === "accept" && (
          <div style={{ display: "grid", gap: "var(--space-3)", justifyItems: "start" }}>
            <Icon name="check_circle" size="lg" style={{ color: "var(--success)" }} />
            <p>Te sumaste al grupo &quot;{invitation?.group_nombre}&quot;.</p>
            <Link href="/hoy" className="gp-btn gp-btn--filled">
              Ir a la app
            </Link>
          </div>
        )}

        {result === "reject" && <p>Rechazaste la invitación.</p>}
      </div>
    </div>
  );
}
