"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

/**
 * Protege las rutas de `(app)`: sin sesión redirige a Bienvenida. Mismo patrón de
 * `getSession`/`onAuthStateChange` que ya usan `app/bienvenida/page.tsx` y `app/registro/page.tsx`.
 */
export function AuthGuard({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      if (data.session) setAuthorized(true);
      else router.replace("/bienvenida");
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      if (session) setAuthorized(true);
      else router.replace("/bienvenida");
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [router]);

  if (!authorized) return null;
  return <>{children}</>;
}
