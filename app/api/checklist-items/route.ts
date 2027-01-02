import { NextRequest, NextResponse } from "next/server";
import {
  canAccessChecklistParent,
  getAuthenticatedUser,
  getSupabaseServerClient,
  type ChecklistParentRef,
} from "@/lib/supabase-server";
import type { ChecklistItemInsert } from "@/types/checklist-item";

/** Lee el padre (`task_id` o `event_id`, exactamente uno) de la query o del body. */
function readParent(taskId: unknown, eventId: unknown): ChecklistParentRef | null {
  const task = typeof taskId === "string" && taskId ? taskId : null;
  const event = typeof eventId === "string" && eventId ? eventId : null;
  if (task && !event) return { taskId: task };
  if (event && !task) return { eventId: event };
  return null;
}

/** Ítems de la checklist de una tarea (`?task_id=`) o de un evento (`?event_id=`), en orden. */
export async function GET(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const parent = readParent(params.get("task_id"), params.get("event_id"));
  if (!parent) return NextResponse.json({ error: "Indicá task_id o event_id (uno solo)" }, { status: 400 });

  const supabase = getSupabaseServerClient();
  if (!(await canAccessChecklistParent(supabase, user.id, parent))) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  let query = supabase.from("checklist_items").select("*");
  query = parent.taskId ? query.eq("task_id", parent.taskId) : query.eq("event_id", parent.eventId);
  const { data, error } = await query.order("orden", { ascending: true }).order("created_at", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

/** Agrega uno o varios ítems al final de la checklist: `{ task_id | event_id, items: string[] }`. */
export async function POST(request: NextRequest) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const body = await request.json();
  const parent = readParent(body.task_id, body.event_id);
  if (!parent) return NextResponse.json({ error: "Indicá task_id o event_id (uno solo)" }, { status: 400 });

  const textos = Array.isArray(body.items)
    ? body.items.filter((t: unknown): t is string => typeof t === "string").map((t: string) => t.trim()).filter(Boolean)
    : [];
  if (textos.length === 0) return NextResponse.json({ error: "items no puede estar vacío" }, { status: 400 });

  const supabase = getSupabaseServerClient();
  if (!(await canAccessChecklistParent(supabase, user.id, parent))) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  // Los nuevos van después del último ítem actual.
  let ultimo = supabase.from("checklist_items").select("orden");
  ultimo = parent.taskId ? ultimo.eq("task_id", parent.taskId) : ultimo.eq("event_id", parent.eventId);
  const { data: maxRow } = await ultimo.order("orden", { ascending: false }).limit(1).maybeSingle();
  const base = maxRow ? (maxRow.orden as number) + 1 : 0;

  const filas: ChecklistItemInsert[] = textos.map((texto: string, i: number) => ({
    user_id: user.id,
    task_id: parent.taskId ?? null,
    event_id: parent.eventId ?? null,
    texto,
    orden: base + i,
  }));

  const { data, error } = await supabase.from("checklist_items").insert(filas).select();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const ordenados = [...(data ?? [])].sort((a, b) => a.orden - b.orden);
  return NextResponse.json(ordenados, { status: 201 });
}
