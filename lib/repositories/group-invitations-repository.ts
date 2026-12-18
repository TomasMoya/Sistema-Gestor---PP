import { getSupabaseBrowserClient } from "../supabase-browser";
import type { GroupInvitation } from "@/types/group-invitation";

export type InvitationInfo = GroupInvitation & { group_nombre: string };

/**
 * Pantalla pública `/invitaciones/[token]`: a diferencia del resto de los repositorios, NO usa
 * `apiFetch` para el GET (quien abre el link puede no estar logueado todavía), y adjunta el token
 * de sesión a mano para el POST solo cuando existe.
 */
export const groupInvitationsRepository = {
  async getInvitation(token: string): Promise<InvitationInfo | null> {
    const res = await fetch(`/api/group-invitations/${token}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error("No se pudo cargar la invitación");
    return res.json();
  },

  async respond(token: string, action: "accept" | "reject"): Promise<GroupInvitation> {
    const supabase = getSupabaseBrowserClient();
    const { data } = await supabase.auth.getSession();
    const accessToken = data.session?.access_token;

    const res = await fetch(`/api/group-invitations/${token}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
      body: JSON.stringify({ action }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => null);
      throw new Error(body?.error ?? "No se pudo responder la invitación");
    }
    return res.json();
  },
};
