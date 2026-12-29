import { NextRequest, NextResponse } from "next/server";
import { readLocationFields } from "@/lib/mapa/location";
import { getAuthenticatedUser, getSupabaseServerClient, getUserGroupIds, ownOrGroupFilter } from "@/lib/supabase-server";
import type { TaskUpdate } from "@/types/task";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { id } = await params;
  const supabase = getSupabaseServerClient();
  const groupIds = await getUserGroupIds(supabase, user.id);

  const { data, error } = await supabase.from("tasks").select("*").eq("id", id).or(ownOrGroupFilter(user.id, groupIds)).single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 404 });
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

  const camposPermitidos = [
    "category_id",
    "titulo",
    "nota",
    "fecha_vencimiento",
    "costo_previsto",
    "prioridad",
    "estado",
    "recordatorio",
    "es_pago",
    "eliminado",
  ] as const;

  const update: TaskUpdate = {};
  for (const campo of camposPermitidos) {
    if (campo in body) (update as Record<string, unknown>)[campo] = body[campo];
  }

  const ubicacion = readLocationFields(body);
  if ("error" in ubicacion) return NextResponse.json({ error: ubicacion.error }, { status: 400 });
  Object.assign(update, ubicacion.fields);

  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "No se envió ningún campo para actualizar" }, { status: 400 });
  }

  const { data, error } = await supabase
    .from("tasks")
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

/** Borrado lógico: marca `eliminado` en vez de borrar la fila. */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { id } = await params;
  const supabase = getSupabaseServerClient();
  const groupIds = await getUserGroupIds(supabase, user.id);

  const { error } = await supabase.from("tasks").update({ eliminado: true }).eq("id", id).or(ownOrGroupFilter(user.id, groupIds));

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
