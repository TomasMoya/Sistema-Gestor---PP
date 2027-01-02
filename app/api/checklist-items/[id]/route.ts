import { NextRequest, NextResponse } from "next/server";
import { canAccessChecklistParent, getAuthenticatedUser, getSupabaseServerClient } from "@/lib/supabase-server";
import type { ChecklistItem, ChecklistItemUpdate } from "@/types/checklist-item";

type Supabase = ReturnType<typeof getSupabaseServerClient>;

/** Busca el ítem y confirma que el usuario puede ver su tarea/evento; si no, `null` (→ 404). */
async function findAccessibleItem(supabase: Supabase, userId: string, id: string) {
  const { data } = await supabase.from("checklist_items").select("id, task_id, event_id").eq("id", id).maybeSingle();
  if (!data) return null;
  const item = data as Pick<ChecklistItem, "id" | "task_id" | "event_id">;
  const parent = item.task_id ? { taskId: item.task_id } : item.event_id ? { eventId: item.event_id } : null;
  if (!parent || !(await canAccessChecklistParent(supabase, userId, parent))) return null;
  return item;
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { id } = await params;
  const body = await request.json();

  // Lista blanca: `apiFetch` agrega `group_id` al body y esta tabla no tiene esa columna.
  const update: ChecklistItemUpdate = {};
  if (typeof body.texto === "string") {
    const texto = body.texto.trim();
    if (!texto) return NextResponse.json({ error: "texto no puede quedar vacío" }, { status: 400 });
    update.texto = texto;
  }
  if (typeof body.hecho === "boolean") update.hecho = body.hecho;
  if (typeof body.orden === "number") update.orden = body.orden;
  if (Object.keys(update).length === 0) {
    return NextResponse.json({ error: "No se envió ningún campo para actualizar" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();
  if (!(await findAccessibleItem(supabase, user.id, id))) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  const { data, error } = await supabase.from("checklist_items").update(update).eq("id", id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(data);
}

/** Borrado real: un ítem de checklist no necesita "Deshacer" ni borrado lógico. */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.json({ error: "No autenticado" }, { status: 401 });

  const { id } = await params;
  const supabase = getSupabaseServerClient();
  if (!(await findAccessibleItem(supabase, user.id, id))) {
    return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  }

  const { error } = await supabase.from("checklist_items").delete().eq("id", id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return new NextResponse(null, { status: 204 });
}
