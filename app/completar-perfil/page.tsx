"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CompletarPerfilScreen, type RegistroUsuario } from "@/components/perfil/CompletarPerfilScreen";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { userDataRepository } from "@/lib/repositories/user-data-repository";

export default function CompletarPerfilPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [accountEmail, setAccountEmail] = useState("");

  // Sin sesión -> Bienvenida. Con sesión y perfil ya completo -> Hoy (esta pantalla aparece una sola vez).
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      if (!data.session) {
        router.replace("/bienvenida");
        return;
      }
      setAccountEmail(data.session.user.email ?? "");
      const perfil = await userDataRepository.getUserData();
      if (!active) return;
      if (perfil) {
        router.replace("/hoy");
        return;
      }
      setReady(true);
    });

    return () => {
      active = false;
    };
  }, [router]);

  async function handleSubmit(data: RegistroUsuario) {
    await userDataRepository.saveUserData({
      nombre: data.nombre,
      apellido: data.apellido,
      email: data.email,
      celular_codigo: data.celular?.codigo ?? null,
      celular_numero: data.celular?.numero ?? null,
      pais: data.pais,
      moneda: data.moneda,
    });
    router.replace("/hoy");
  }

  async function handleLogout() {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    router.replace("/bienvenida");
  }

  if (!ready) return null;
  return <CompletarPerfilScreen onSubmit={handleSubmit} onLogout={handleLogout} defaultEmail={accountEmail} />;
}
