const RESEND_API_URL = "https://api.resend.com/emails";

/**
 * Remitente de prueba de Resend (sin dominio propio verificado todavía): solo entrega al correo
 * de la cuenta de Resend del usuario, no a cualquier destinatario real. Cuando se verifique un
 * dominio propio, cambiar por uno de ese dominio (p. ej. "Sistema Gestor <invitaciones@tudominio.com>").
 */
const SANDBOX_FROM = "Sistema Gestor <onboarding@resend.dev>";

/** Envía el mail de invitación a un grupo vía Resend (`RESEND_API_KEY` del lado del servidor, nunca expuesta al cliente). */
export async function sendGroupInvitationEmail(params: {
  to: string;
  groupName: string;
  token: string;
  appUrl: string;
}): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error("Falta RESEND_API_KEY en el entorno");

  const link = `${params.appUrl}/invitaciones/${params.token}`;

  const res = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: SANDBOX_FROM,
      to: params.to,
      subject: `Te invitaron al grupo "${params.groupName}"`,
      html: `
        <p>Te invitaron a sumarte al grupo <b>${escapeHtml(params.groupName)}</b> en Sistema Gestor.</p>
        <p><a href="${link}">Aceptar o rechazar la invitación</a></p>
        <p style="color:#817567;font-size:13px">Si no esperabas este correo, podés ignorarlo.</p>
      `,
    }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`No se pudo enviar el mail de invitación: ${detail}`);
  }
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]!);
}
