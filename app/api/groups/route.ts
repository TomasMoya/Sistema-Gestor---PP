import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/supabase-server";
import type { GroupInsert } from "@/types/group";

/** Grupos de gestión del usuario (comparten tareas/finanzas/calendario/metas/categorías entre sus miembros). */
export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const { data: memberships, error: membershipsError } = await supabase
    .from("group_members")
    .select("group_id")
    .eq("user_id", user.id);
  if (membershipsError) {
    return NextResponse.json({ error: membershipsError.message }, { status: 500 });
  }

  const groupIds = memberships.map((m) => m.group_id);
  if (groupIds.length === 0) return NextResponse.json([]);

  const { data, error } = await supabase.from("groups").select("*").in("id", groupIds).order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

/** Crea el grupo y agrega al creador como admin. Invitar a otras personas es un flujo aparte, todavía no implementado. */
export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const body = await request.json();

  if (!body.nombre) {
    return NextResponse.json({ error: "nombre es obligatorio" }, { status: 400 });
  }

  const nuevoGrupo: GroupInsert = { nombre: body.nombre, created_by: user.id };
  const { data: group, error: groupError } = await supabase.from("groups").insert(nuevoGrupo).select().single();
  if (groupError) {
    return NextResponse.json({ error: groupError.message }, { status: 500 });
  }

  const { error: memberError } = await supabase
    .from("group_members")
    .insert({ group_id: group.id, user_id: user.id, role: "admin" });
  if (memberError) {
    return NextResponse.json({ error: memberError.message }, { status: 500 });
  }

  return NextResponse.json(group, { status: 201 });
}
