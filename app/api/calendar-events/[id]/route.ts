import { NextRequest, NextResponse } from "next/server";
import { readLocationFields } from "@/lib/mapa/location";
import { getAuthenticatedUser, getSupabaseServerClient, getUserGroupIds, ownOrGroupFilter } from "@/lib/supabase-server";
import type { CalendarEventUpdate } from "@/types/calendar-event";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { id } = await params;
  const supabase = getSupabaseServerClient();
  const groupIds = await getUserGroupIds(supabase, user.id);

  const { data, error } = await supabase
    .from("calendar_events")
    .select("*")
    .eq("id", id)
    .eq("eliminado", false)
    .or(ownOrGroupFilter(user.id, groupIds))
    .single();

  if (error) {
    const status = error.code === "PGRST116" ? 404 : 500;
    return NextResponse.json({ error: error.message }, { status });
  }

  return NextResponse.json(data);
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { id } = await params;
  const supabase = getSupabaseServerClient();
  const groupIds = await getUserGroupIds(supabase, user.id);
  const body = await request.json();

  const camposPermitidos = ["titulo", "descripcion", "fecha", "category_id", "eliminado"] as const;
  const update: CalendarEventUpdate = {};
  for (const campo of camposPermitidos) {
    if (campo in body) (update as Record<string, unknown>)[campo] = body[campo];
  }

  if (update.fecha === "") update.fecha = null;
  const ubicacion = readLocationFields(body);
  if ("error" in ubicacion) return NextResponse.json({ error: ubicacion.error }, { status: 400 });
  Object.assign(update, ubicacion.fields);

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "No se envió ningún campo para actualizar" }, { status: 400 });
  }
  if ("titulo" in update && !update.titulo) {
    return NextResponse.json({ error: "titulo no puede quedar vacío" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("calendar_events")
    .update(update)
    .eq("id", id)
    .or(ownOrGroupFilter(user.id, groupIds))
    .select()
    .single();

  if (error) {
    // Check `calendar_events_fecha_o_ubicacion`: el cambio dejaría al evento sin fecha ni ubicación.
    if (error.code === "23514") {
      return NextResponse.json({ error: "El evento necesita una fecha o una ubicación" }, { status: 400 });
    }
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
