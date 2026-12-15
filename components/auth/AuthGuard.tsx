"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { userDataRepository } from "@/lib/repositories/user-data-repository";

/**
 * Protege las rutas de `(app)`: sin sesión redirige a Bienvenida; con sesión pero sin perfil
 * completado (tabla `user_data`, ver `CompletarPerfilScreen`) redirige a Completar perfil antes
 * de dejar entrar. Mismo patrón de `getSession`/`onAuthStateChange` que ya usan
 * `app/bienvenida/page.tsx` y `app/registro/page.tsx`.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let active = true;

    async function checkSession(session: { user: unknown } | null) {
      if (!active) return;
      if (!session) {
        router.replace("/bienvenida");
        return;
      }
      const perfil = await userDataRepository.getUserData();
      if (!active) return;
      if (!perfil) {
        router.replace("/completar-perfil");
        return;
      }
      setAuthorized(true);
    }

    supabase.auth.getSession().then(({ data }) => checkSession(data.session));

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      checkSession(session);
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [router]);

  if (!authorized) return null;
  return <>{children}</>;
}
