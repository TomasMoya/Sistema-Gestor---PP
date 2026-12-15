import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser, getSupabaseServerClient } from "@/lib/supabase-server";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { id } = await params;
  const supabase = getSupabaseServerClient();

  const { data: goal, error: goalError } = await supabase
    .from("savings_goals")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .eq("eliminado", false)
    .single();

  if (goalError) {
    return NextResponse.json({ error: goalError.message }, { status: 404 });
  }

  const { data: deposits, error: depositsError } = await supabase
    .from("transactions")
    .select("*")
    .eq("user_id", user.id)
    .eq("savings_goal_id", id)
    .eq("eliminado", false)
    .order("fecha", { ascending: false });

  if (depositsError) {
    return NextResponse.json({ error: depositsError.message }, { status: 500 });
  }

  const ahorrado = deposits.reduce((sum, row) => sum + row.monto, 0);

  return NextResponse.json({ ...goal, ahorrado, depositos: deposits });
}
