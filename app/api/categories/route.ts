import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient, getUserGroupIds } from "@/lib/supabase-server";
import { isHexColor } from "@/lib/color";
import type { CategoryInsert } from "@/types/category";

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const tipo = request.nextUrl.searchParams.get("tipo");
  const includeGoals = request.nextUrl.searchParams.get("includeGoals") === "true";
  const groupId = request.nextUrl.searchParams.get("group_id");

  let query = supabase.from("categories").select("*").order("nombre", { ascending: true });

  if (groupId) {
    const groupIds = await getUserGroupIds(supabase, user.id);
    if (!groupIds.includes(groupId)) {
      return NextResponse.json({ error: "No pertenecés a ese grupo" }, { status: 403 });
    }
    query = query.eq("group_id", groupId);
  } else {
    query = query.eq("user_id", user.id).is("group_id", null);
  }

  if (tipo) query = query.eq("tipo", tipo);
  // Las categorías auto-creadas para metas de ahorro no deben aparecer en el selector normal
  // (Tareas/Finanzas); solo se incluyen cuando el pedido las necesita explícitamente (p. ej. para
  // resolver nombre/ícono de los depósitos en "Gastos por categoría").
  if (!includeGoals) query = query.is("savings_goal_id", null);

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

  if (!body.nombre || !body.tipo) {
    return NextResponse.json({ error: "nombre y tipo son obligatorios" }, { status: 400 });
  }

  const color = body.color ?? null;
  if (color !== null && !isHexColor(color)) {
    return NextResponse.json({ error: "color debe tener el formato #rrggbb" }, { status: 400 });
  }

  const groupId = body.group_id ?? null;
  if (groupId) {
    const groupIds = await getUserGroupIds(supabase, user.id);
    if (!groupIds.includes(groupId)) {
      return NextResponse.json({ error: "No pertenecés a ese grupo" }, { status: 403 });
    }
  }

  const nuevaCategoria: CategoryInsert = {
    user_id: user.id,
    nombre: body.nombre,
    tipo: body.tipo,
    icono: body.icono ?? null,
    color,
    savings_goal_id: body.savings_goal_id ?? null,
    group_id: groupId,
  };

  const { data, error } = await supabase.from("categories").insert(nuevaCategoria).select().single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
