import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let browserClient: SupabaseClient | undefined;

/** Cliente de Supabase para el navegador (login/registro); usa la anon key, nunca la secret key. Singleton para no crear más de un GoTrueClient. */
export function getSupabaseBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error("Faltan NEXT_PUBLIC_SUPABASE_URL o NEXT_PUBLIC_SUPABASE_ANON_KEY en el entorno");
  }

  browserClient = createClient(url, key);
  return browserClient;
}

/**
 * `fetch` a `/api/*` que adjunta el access token de la sesión actual (`Authorization: Bearer ...`),
 * así el servidor sabe qué usuario hace la llamada (ver `getAuthenticatedUser` en `lib/supabase-server.ts`).
 * Todos los repositorios deben usar esto en vez de `fetch` para llamar a la API propia.
 */
export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const supabase = getSupabaseBrowserClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  return fetch(url, { ...init, headers });
}
