import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/supabase-server";

/** Estado de una invitación por token (pantalla pública `/invitaciones/[token]`); no requiere login para leerla. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = getSupabaseServerClient();

  const { data: invitation, error } = await supabase.from("group_invitations").select("*").eq("token", token).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!invitation) return NextResponse.json({ error: "Invitación no encontrada" }, { status: 404 });

  const { data: group } = await supabase.from("groups").select("nombre").eq("id", invitation.group_id).maybeSingle();

  return NextResponse.json({ ...invitation, group_nombre: group?.nombre ?? "" });
}

/** Aceptar/rechazar: requiere sesión, y que el correo logueado coincida con el invitado. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body = await request.json();
  const action = body.action;
  if (action !== "accept" && action !== "reject") {
    return NextResponse.json({ error: "action debe ser 'accept' o 'reject'" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();

  const { data: invitation, error } = await supabase.from("group_invitations").select("*").eq("token", token).maybeSingle();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!invitation) return NextResponse.json({ error: "Invitación no encontrada" }, { status: 404 });
  if (invitation.status !== "pending") {
    return NextResponse.json({ error: "Esta invitación ya fue respondida" }, { status: 409 });
  }
  if ((user.email ?? "").toLowerCase() !== invitation.invited_email.toLowerCase()) {
    return NextResponse.json({ error: "Esta invitación es para otro correo" }, { status: 403 });
  }

  if (action === "accept") {
    const { error: memberError } = await supabase
      .from("group_members")
      .insert({ group_id: invitation.group_id, user_id: user.id, role: "member" });
    if (memberError && !memberError.message.includes("duplicate")) {
      return NextResponse.json({ error: memberError.message }, { status: 500 });
    }
  }

  const { data: updated, error: updateError } = await supabase
    .from("group_invitations")
    .update({ status: action === "accept" ? "accepted" : "rejected", responded_at: new Date().toISOString() })
    .eq("id", invitation.id)
    .select()
    .single();
  if (updateError) return NextResponse.json({ error: updateError.message }, { status: 500 });

  return NextResponse.json(updated);
}
