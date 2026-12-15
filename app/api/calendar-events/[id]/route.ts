import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient, getUserGroupIds, ownOrGroupFilter } from "@/lib/supabase-server";
import type { CalendarEventUpdate } from "@/types/calendar-event";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { id } = await params;
  const supabase = getSupabaseServerClient();
  const groupIds = await getUserGroupIds(supabase, user.id);
  const body = await request.json();

  const camposPermitidos = ["titulo", "descripcion", "fecha", "eliminado"] as const;
  const update: CalendarEventUpdate = {};
  for (const campo of camposPermitidos) {
    if (campo in body) (update as Record<string, unknown>)[campo] = body[campo];
  }

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "No se envió ningún campo para actualizar" }, { status: 400 });
  }
  if (("titulo" in update && !update.titulo) || ("fecha" in update && !update.fecha)) {
    return NextResponse.json({ error: "titulo y fecha no pueden quedar vacíos" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("calendar_events")
    .update(update)
    .eq("id", id)
    .or(ownOrGroupFilter(user.id, groupIds))
    .select()
    .single();

  if (error) {
    const status = error.code === "PGRST116" ? 404 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }

  return NextResponse.json(data);
}

/** Borrado lógico: marca `eliminado` en vez de borrar la fila (se deshace con PATCH `eliminado: false`). */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { id } = await params;
  const supabase = getSupabaseServerClient();
  const groupIds = await getUserGroupIds(supabase, user.id);

  const { error } = await supabase
    .from("calendar_events")
    .update({ eliminado: true })
    .eq("id", id)
    .or(ownOrGroupFilter(user.id, groupIds));

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return new NextResponse(null, { status: 204 });
}
