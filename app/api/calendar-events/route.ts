import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/supabase-server";
import type { CalendarEventInsert } from "@/types/calendar-event";

/**
 * Eventos propios del calendario (`calendar_events`). Las tareas y los pagos NO se duplican acá:
 * el calendario los lee directo de `tasks`/`transactions`.
 */
export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const { data, error } = await supabase
    .from("calendar_events")
    .select("*")
    .eq("user_id", user.id)
    .eq("eliminado", false)
    .order("fecha", { ascending: true });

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

  if (!body.titulo || !body.fecha) {
    return NextResponse.json({ error: "titulo y fecha son obligatorios" }, { status: 400 });
  }

  const nuevoEvento: CalendarEventInsert = {
    user_id: user.id,
    titulo: body.titulo,
    descripcion: body.descripcion ?? null,
    fecha: body.fecha,
  };

  const { data, error } = await supabase.from("calendar_events").insert(nuevoEvento).select().single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
