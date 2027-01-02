import { createClient, type User } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";

/** Cliente con la secret key: bypassa RLS. Toda consulta debe filtrar `user_id` a mano (ver `getAuthenticatedUser`). */
export function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SECRET_KEY en el entorno");
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

function getSupabaseAnonServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY en el entorno");
  }

  return createClient(url, key, {
    auth: { persistSession: false },
  });
}

/**
 * Identifica al usuario a partir del `Authorization: Bearer <access_token>` que manda el cliente
 * (ver `apiFetch` en `lib/supabase-browser.ts`). Devuelve `null` si no hay token o no es válido;
 * cada ruta de `/api` debe responder 401 en ese caso antes de tocar la base.
 */
export async function getAuthenticatedUser(request: NextRequest): Promise<User | null> {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.toLowerCase().startsWith("bearer ") ? authHeader.slice(7) : null;
  if (!token) return null;

  const supabase = getSupabaseAnonServerClient();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user;
}

/** IDs de los grupos a los que pertenece el usuario (ítems compartidos que debe poder ver/editar). */
export async function getUserGroupIds(
  supabase: ReturnType<typeof getSupabaseServerClient>,
  userId: string,
): Promise<string[]> {
  const { data, error } = await supabase.from("group_members").select("group_id").eq("user_id", userId);
  if (error || !data) return [];
  return data.map((row) => row.group_id as string);
}

/**
 * Filtro reutilizable para `.or(...)` de supabase-js: un ítem propio, o de un grupo al que
 * pertenece el usuario. Se usa en las rutas `[id]` (GET/PATCH/DELETE de un ítem puntual), donde
 * no alcanza con filtrar por `user_id` porque cualquier miembro del grupo puede editar/borrar lo
 * que agregó otro.
 */
export function ownOrGroupFilter(userId: string, groupIds: string[]): string {
  if (groupIds.length === 0) return `user_id.eq.${userId}`;
  return `user_id.eq.${userId},group_id.in.(${groupIds.join(",")})`;
}

/** Padre de una checklist: una tarea o un evento (exactamente uno de los dos). */
export type ChecklistParentRef = { taskId: string; eventId?: undefined } | { eventId: string; taskId?: undefined };

/**
 * Los ítems de checklist no tienen `user_id`/`group_id` propios que alcancen para autorizar:
 * se puede tocar un ítem si se puede ver su tarea o su evento (propio o de un grupo del usuario,
 * y sin borrar). Devuelve `true` si el padre es accesible.
 */
export async function canAccessChecklistParent(
  supabase: ReturnType<typeof getSupabaseServerClient>,
  userId: string,
  parent: ChecklistParentRef,
): Promise<boolean> {
  const groupIds = await getUserGroupIds(supabase, userId);
  const table = parent.taskId ? "tasks" : "calendar_events";
  const id = parent.taskId ?? parent.eventId;
  const { data, error } = await supabase
    .from(table)
    .select("id")
    .eq("id", id)
    .eq("eliminado", false)
    .or(ownOrGroupFilter(userId, groupIds))
    .maybeSingle();
  return !error && data != null;
}
