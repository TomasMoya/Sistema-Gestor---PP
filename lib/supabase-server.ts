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
