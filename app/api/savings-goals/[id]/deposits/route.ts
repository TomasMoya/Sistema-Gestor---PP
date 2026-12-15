import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient, getUserGroupIds, ownOrGroupFilter } from "@/lib/supabase-server";
import type { TransactionInsert } from "@/types/transaction";

/** Crea un depósito (gasto vinculado) en una meta. El monto se recorta a lo que falte: la barra de progreso nunca pasa del 100 %. */
export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();
  const monto = Number(body.monto);
  if (!monto || monto <= 0) {
    return NextResponse.json({ error: "monto debe ser mayor a 0" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  const groupIds = await getUserGroupIds(supabase, user.id);

  const { data: goal, error: goalError } = await supabase
    .from("savings_goals")
    .select("*")
    .eq("id", id)
    .or(ownOrGroupFilter(user.id, groupIds))
    .eq("eliminado", false)
    .single();
  if (goalError) {
    return NextResponse.json({ error: "No se encontró la meta" }, { status: 404 });
  }

  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("id")
    .eq("savings_goal_id", id)
    .single();
  if (categoryError) {
    return NextResponse.json({ error: categoryError.message }, { status: 500 });
  }

  // No filtra por `user_id`: en una meta de grupo, los depósitos de cualquier miembro cuentan para el total.
  const { data: existingDeposits, error: existingError } = await supabase
    .from("transactions")
    .select("monto")
    .eq("savings_goal_id", id)
    .eq("eliminado", false);
  if (existingError) {
    return NextResponse.json({ error: existingError.message }, { status: 500 });
  }

  const ahorradoActual = existingDeposits.reduce((sum, row) => sum + row.monto, 0);
  const restante = goal.objetivo - ahorradoActual;
  if (restante <= 0) {
    return NextResponse.json({ error: "La meta ya está completa" }, { status: 400 });
  }
  const montoDepositado = Math.min(monto, restante);

  const deposito: TransactionInsert = {
    user_id: user.id,
    tipo: "gasto",
    monto: montoDepositado,
    currency: goal.moneda,
    category_id: category.id,
    fecha: new Date().toISOString().slice(0, 10),
    descripcion: `Depósito: ${goal.nombre}`,
    savings_goal_id: id,
    group_id: goal.group_id,
  };
  const { data: created, error: depositoError } = await supabase.from("transactions").insert(deposito).select().single();
  if (depositoError) {
    return NextResponse.json({ error: depositoError.message }, { status: 500 });
  }

  const ahorrado = ahorradoActual + montoDepositado;
  let logradoAt = goal.logrado_at;
  if (ahorrado >= goal.objetivo && !logradoAt) {
    logradoAt = new Date().toISOString();
    await supabase.from("savings_goals").update({ logrado_at: logradoAt }).eq("id", id);
  }

  return NextResponse.json({
    goal: { ...goal, logrado_at: logradoAt, ahorrado },
    deposito: created,
  });
}
