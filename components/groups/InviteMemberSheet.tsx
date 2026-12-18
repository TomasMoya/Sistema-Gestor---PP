"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Sheet } from "@/components/ui/Sheet";

interface InviteMemberSheetProps {
  onClose: () => void;
  onSubmit: (email: string) => Promise<void>;
}

/** Pide el correo de la persona a invitar; el mail para aceptar/rechazar se manda desde el backend (Resend). */
export function InviteMemberSheet({ onClose, onSubmit }: InviteMemberSheetProps) {
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submitting || !email.trim()) return;
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(email.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo enviar la invitación");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Sheet
      title="Invitar a alguien más"
      onClose={onClose}
      footer={
        <>
          <Button variant="text" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button variant="filled" icon="send" type="submit" form="invite-member-form" loading={submitting}>
            Invitar
          </Button>
        </>
      }
    >
      <form id="invite-member-form" onSubmit={handleSubmit} style={{ display: "grid", gap: "var(--space-2)" }}>
        <Field label="Correo electrónico" htmlFor="invite-email">
          <input
            id="invite-email"
            type="email"
            className="gp-field__control"
            placeholder="persona@correo.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
            autoFocus
          />
        </Field>
        <p className="gp-field__hint">Se le enviará un correo al usuario para aceptar/rechazar la invitación.</p>
        {error && (
          <p style={{ color: "var(--danger)", fontSize: 13, margin: 0 }} role="alert">
            {error}
          </p>
        )}
      </form>
    </Sheet>
  );
}
