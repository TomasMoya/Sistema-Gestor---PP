import { NextRequest, NextResponse } from "next/server";
import { readLocationFields } from "@/lib/mapa/location";
import { getAuthenticatedUser, getSupabaseServerClient, getUserGroupIds } from "@/lib/supabase-server";
import type { CalendarEventInsert } from "@/types/calendar-event";

/**
 * Eventos propios del calendario (`calendar_events`). Las tareas y los pagos NO se duplican acá:
 * el calendario los lee directo de `tasks`/`transactions`.
 */
export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const groupId = request.nextUrl.searchParams.get("group_id");

  let query = supabase.from("calendar_events").select("*").eq("eliminado", false).order("fecha", { ascending: true });

  if (groupId) {
    const groupIds = await getUserGroupIds(supabase, user.id);
    if (!groupIds.includes(groupId)) {
      return NextResponse.json({ error: "No pertenecés a ese grupo" }, { status: 403 });
    }
    query = query.eq("group_id", groupId);
  } else {
    query = query.eq("user_id", user.id).is("group_id", null);
  }

  const { data, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const body = await request.json();

  if (!body.titulo) {
    return NextResponse.json({ error: "titulo es obligatorio" }, { status: 400 });
  }
  const ubicacion = readLocationFields(body);
  if ("error" in ubicacion) return NextResponse.json({ error: ubicacion.error }, { status: 400 });
  if (!body.fecha && ubicacion.fields.latitud == null) {
    return NextResponse.json({ error: "El evento necesita una fecha o una ubicación" }, { status: 400 });
  }

  const groupId = body.group_id ?? null;
  if (groupId) {
    const groupIds = await getUserGroupIds(supabase, user.id);
    if (!groupIds.includes(groupId)) {
      return NextResponse.json({ error: "No pertenecés a ese grupo" }, { status: 403 });
    }
  }

  const nuevoEvento: CalendarEventInsert = {
    user_id: user.id,
    titulo: body.titulo,
    descripcion: body.descripcion ?? null,
    fecha: body.fecha || null,
    category_id: body.category_id ?? null,
    ...ubicacion.fields,
    group_id: groupId,
  };

  const { data, error } = await supabase.from("calendar_events").insert(nuevoEvento).select().single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
