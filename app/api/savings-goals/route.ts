import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/supabase-server";
import type { SavingsGoalInsert } from "@/types/savings-goal";
import type { CategoryInsert } from "@/types/category";
import type { TransactionInsert } from "@/types/transaction";

/** Suma, por meta, el monto de sus depósitos (transacciones de gasto vinculadas, no eliminadas). */
async function fetchSavedAmounts(
  supabase: ReturnType<typeof getSupabaseServerClient>,
  userId: string,
  goalIds: string[],
): Promise<Map<string, number>> {
  const saved = new Map<string, number>();
  if (goalIds.length === 0) return saved;

  const { data, error } = await supabase
    .from("transactions")
    .select("savings_goal_id, monto")
    .eq("user_id", userId)
    .eq("eliminado", false)
    .in("savings_goal_id", goalIds);

  if (error) throw new Error(error.message);
  for (const row of data as { savings_goal_id: string; monto: number }[]) {
    saved.set(row.savings_goal_id, (saved.get(row.savings_goal_id) ?? 0) + row.monto);
  }
  return saved;
}

export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const { data: goals, error } = await supabase
    .from("savings_goals")
    .select("*")
    .eq("user_id", user.id)
    .eq("eliminado", false)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const saved = await fetchSavedAmounts(supabase, user.id, goals.map((g) => g.id));
  const enriched = goals.map((goal) => ({ ...goal, ahorrado: saved.get(goal.id) ?? 0 }));

  return NextResponse.json(enriched);
}

export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const supabase = getSupabaseServerClient();
  const body = await request.json();

  if (!body.nombre || !body.objetivo || body.objetivo <= 0 || !body.moneda) {
    return NextResponse.json({ error: "nombre, objetivo (> 0) y moneda son obligatorios" }, { status: 400 });
  }

  const nuevaMeta: SavingsGoalInsert = {
    user_id: user.id,
    nombre: body.nombre,
    objetivo: body.objetivo,
    moneda: body.moneda,
    icono: body.icono ?? undefined,
    plazo: body.plazo ?? undefined,
  };

  const { data: goal, error: goalError } = await supabase.from("savings_goals").insert(nuevaMeta).select().single();
  if (goalError) {
    return NextResponse.json({ error: goalError.message }, { status: 500 });
  }

  // Categoría auto-creada para que los depósitos de esta meta aparezcan en "Gastos por categoría".
  const nuevaCategoria: CategoryInsert = {
    user_id: user.id,
    nombre: goal.nombre,
    tipo: "gasto",
    icono: goal.icono,
    savings_goal_id: goal.id,
  };
  const { data: category, error: categoryError } = await supabase.from("categories").insert(nuevaCategoria).select().single();
  if (categoryError) {
    return NextResponse.json({ error: categoryError.message }, { status: 500 });
  }

  let ahorrado = 0;
  const ahorradoInicial = Number(body.ahorradoInicial) || 0;
  if (ahorradoInicial > 0) {
    ahorrado = Math.min(ahorradoInicial, goal.objetivo);
    const deposito: TransactionInsert = {
      user_id: user.id,
      tipo: "gasto",
      monto: ahorrado,
      currency: goal.moneda,
      category_id: category.id,
      fecha: new Date().toISOString().slice(0, 10),
      descripcion: `Depósito inicial: ${goal.nombre}`,
      savings_goal_id: goal.id,
    };
    const { error: depositoError } = await supabase.from("transactions").insert(deposito);
    if (depositoError) {
      return NextResponse.json({ error: depositoError.message }, { status: 500 });
    }
    if (ahorrado >= goal.objetivo) {
      await supabase.from("savings_goals").update({ logrado_at: new Date().toISOString() }).eq("id", goal.id);
      goal.logrado_at = new Date().toISOString();
    }
  }

  return NextResponse.json({ ...goal, ahorrado }, { status: 201 });
}
