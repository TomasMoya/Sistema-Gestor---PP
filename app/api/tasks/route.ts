import { NextRequest, NextResponse } from "next/server";
import { readLocationFields } from "@/lib/mapa/location";
import { getAuthenticatedUser, getSupabaseServerClient, getUserGroupIds } from "@/lib/supabase-server";
import type { TaskInsert } from "@/types/task";

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const categoryId = request.nextUrl.searchParams.get("category_id");
  const groupId = request.nextUrl.searchParams.get("group_id");

  let query = supabase.from("tasks").select("*").eq("eliminado", false).order("fecha_vencimiento", { ascending: true });

  if (groupId) {
    const groupIds = await getUserGroupIds(supabase, user.id);
    if (!groupIds.includes(groupId)) {
      return NextResponse.json({ error: "No pertenecés a ese grupo" }, { status: 403 });
    }
    query = query.eq("group_id", groupId);
  } else {
    query = query.eq("user_id", user.id).is("group_id", null);
  }

  if (categoryId) {
    query = query.eq("category_id", categoryId);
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

  const groupId = body.group_id ?? null;
  if (groupId) {
    const groupIds = await getUserGroupIds(supabase, user.id);
    if (!groupIds.includes(groupId)) {
      return NextResponse.json({ error: "No pertenecés a ese grupo" }, { status: 403 });
    }
  }

  const nuevaTarea: TaskInsert = {
    user_id: user.id,
    titulo: body.titulo,
    category_id: body.category_id ?? null,
    nota: body.nota ?? null,
    fecha_vencimiento: body.fecha_vencimiento ?? null,
    costo_previsto: body.costo_previsto ?? null,
    prioridad: body.prioridad ?? "media",
    estado: body.estado ?? "pendiente",
    recordatorio: body.recordatorio ?? null,
    es_pago: body.es_pago ?? false,
    ...ubicacion.fields,
    group_id: groupId,
  };

  const { data, error } = await supabase.from("tasks").insert(nuevaTarea).select().single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
