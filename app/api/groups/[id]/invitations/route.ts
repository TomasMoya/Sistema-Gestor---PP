import { NextRequest, NextResponse } from "next/server";
import { sendGroupInvitationEmail } from "@/lib/email/resend";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/supabase-server";
import type { GroupInvitationInsert } from "@/types/group-invitation";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Invita a alguien por correo a un grupo (botón "Invitar a alguien más" del modal Miembros). */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: groupId } = await params;
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body = await request.json();
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL_RE.test(email)) {
    return NextResponse.json({ error: "Ingresá un correo válido" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();

  const { data: group, error: groupError } = await supabase.from("groups").select("id, nombre").eq("id", groupId).maybeSingle();
  if (groupError) return NextResponse.json({ error: groupError.message }, { status: 500 });
  if (!group) return NextResponse.json({ error: "Grupo no encontrado" }, { status: 404 });

  const { data: membership } = await supabase
    .from("group_members")
    .select("user_id")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) return NextResponse.json({ error: "No pertenecés a ese grupo" }, { status: 403 });

  const nuevaInvitacion: GroupInvitationInsert = { group_id: groupId, invited_email: email, invited_by: user.id };
  const { data: invitation, error: insertError } = await supabase
    .from("group_invitations")
    .insert(nuevaInvitacion)
    .select()
    .single();
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

  try {
    await sendGroupInvitationEmail({
      to: email,
      groupName: group.nombre,
      token: invitation.token,
      appUrl: new URL(request.url).origin,
    });
  } catch (emailError) {
    return NextResponse.json(
      { error: emailError instanceof Error ? emailError.message : "No se pudo enviar el mail de invitación" },
      { status: 502 },
    );
  }

  return NextResponse.json(invitation, { status: 201 });
}
