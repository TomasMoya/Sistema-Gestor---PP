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

let activeGroupId: string | null = null;

/**
 * Grupo activo del switcher de navegación (`GroupProvider`/`useGroupContext`): `null` = contexto
 * personal. Vive acá (no en cada repositorio) para que `apiFetch` lo adjunte solo, igual que ya
 * hace con el token de sesión — así ningún repositorio ni pantalla necesita pasarlo a mano.
 */
export function setActiveGroupScope(groupId: string | null) {
  activeGroupId = groupId;
}

/**
 * `fetch` a `/api/*` que adjunta el access token de la sesión actual (`Authorization: Bearer ...`),
 * así el servidor sabe qué usuario hace la llamada (ver `getAuthenticatedUser` en `lib/supabase-server.ts`).
 * Todos los repositorios deben usar esto en vez de `fetch` para llamar a la API propia.
 *
 * También adjunta el grupo activo (`group_id`, como query param en GET o campo del body en el
 * resto) para que las rutas de tareas/finanzas/calendario/metas/categorías devuelvan y creen
 * ítems en el contexto correcto (personal o de un grupo) sin que cada repositorio tenga que
 * manejarlo. `/api/groups` queda afuera: administra los grupos en sí, no ítems que puedan pertenecer a uno.
 */
export async function apiFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const supabase = getSupabaseBrowserClient();
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let targetUrl = url;
  let body = init.body;

  if (activeGroupId && url.startsWith("/api/") && !url.startsWith("/api/groups")) {
    const method = (init.method ?? "GET").toUpperCase();
    if (method === "GET") {
      targetUrl += (url.includes("?") ? "&" : "?") + `group_id=${activeGroupId}`;
    } else if (typeof body === "string") {
      try {
        const parsed = JSON.parse(body);
        parsed.group_id = activeGroupId;
        body = JSON.stringify(parsed);
      } catch {
        // El body no es JSON (no pasa en esta app): se manda tal cual, sin adjuntar el grupo.
      }
    }
  }

  return fetch(targetUrl, { ...init, headers, body });
}
