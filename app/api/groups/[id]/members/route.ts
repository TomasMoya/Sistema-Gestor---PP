import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/supabase-server";

/** Miembros de un grupo (modal "Miembros" de Hoy en contexto de grupo). */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id: groupId } = await params;
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();

  const { data: membership } = await supabase
    .from("group_members")
    .select("user_id")
    .eq("group_id", groupId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!membership) return NextResponse.json({ error: "No pertenecés a ese grupo" }, { status: 403 });

  const { data: members, error } = await supabase
    .from("group_members")
    .select("user_id, role, created_at")
    .eq("group_id", groupId)
    .order("created_at", { ascending: true });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const userIds = members.map((m) => m.user_id as string);
  const { data: profiles } = await supabase.from("user_data").select("user_id, nombre, apellido, email").in("user_id", userIds);
  const profileMap = new Map((profiles ?? []).map((p) => [p.user_id as string, p]));

  // Quien todavía no completó su perfil (`user_data`) no tiene nombre/apellido: se resuelve el
  // email real desde Supabase Auth con el cliente admin (service role), para no mostrar un hueco.
  const result = await Promise.all(
    members.map(async (member) => {
      const profile = profileMap.get(member.user_id);
      if (profile) {
        return { user_id: member.user_id, role: member.role, nombre: profile.nombre, apellido: profile.apellido, email: profile.email };
      }
      const { data: authUser } = await supabase.auth.admin.getUserById(member.user_id);
      return { user_id: member.user_id, role: member.role, nombre: null, apellido: null, email: authUser.user?.email ?? "" };
    }),
  );

  return NextResponse.json(result);
}
