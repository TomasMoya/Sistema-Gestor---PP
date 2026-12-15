import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient, getUserGroupIds } from "@/lib/supabase-server";
import type { TransactionInsert } from "@/types/transaction";

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const params = request.nextUrl.searchParams;
  const categoryId = params.get("category_id");
  const tipo = params.get("tipo");
  const desde = params.get("desde");
  const hasta = params.get("hasta");
  const enCalendario = params.get("en_calendario");
  const groupId = params.get("group_id");

  let query = supabase.from("transactions").select("*").eq("eliminado", false).order("fecha", { ascending: false });

  if (groupId) {
    const groupIds = await getUserGroupIds(supabase, user.id);
    if (!groupIds.includes(groupId)) {
      return NextResponse.json({ error: "No pertenecés a ese grupo" }, { status: 403 });
    }
    query = query.eq("group_id", groupId);
  } else {
    query = query.eq("user_id", user.id).is("group_id", null);
  }

  if (categoryId) query = query.eq("category_id", categoryId);
  if (tipo) query = query.eq("tipo", tipo);
  if (desde) query = query.gte("fecha", desde);
  if (hasta) query = query.lte("fecha", hasta);
  if (enCalendario) query = query.eq("en_calendario", enCalendario === "true");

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

  if (!body.tipo || body.monto === undefined) {
    return NextResponse.json({ error: "tipo y monto son obligatorios" }, { status: 400 });
  }

  if (!["ingreso", "gasto"].includes(body.tipo)) {
    return NextResponse.json({ error: "tipo debe ser 'ingreso' o 'gasto'" }, { status: 400 });
  }

  const groupId = body.group_id ?? null;
  if (groupId) {
    const groupIds = await getUserGroupIds(supabase, user.id);
    if (!groupIds.includes(groupId)) {
      return NextResponse.json({ error: "No pertenecés a ese grupo" }, { status: 403 });
    }
  }

  const nuevaTransaccion: TransactionInsert = {
    user_id: user.id,
    tipo: body.tipo,
    monto: body.monto,
    currency: body.currency ?? undefined,
    category_id: body.category_id ?? null,
    task_id: body.task_id ?? null,
    fecha: body.fecha ?? undefined,
    descripcion: body.descripcion ?? null,
    limite: body.limite ?? null,
    en_calendario: body.en_calendario ?? false,
    group_id: groupId,
  };

  const { data, error } = await supabase.from("transactions").insert(nuevaTransaccion).select().single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
