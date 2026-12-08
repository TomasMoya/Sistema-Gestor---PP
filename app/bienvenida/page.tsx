"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { BienvenidaScreen } from "@/components/bienvenida/BienvenidaScreen";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

function mapLoginError(message: string): string {
  if (message.includes("Invalid login credentials")) return "Correo o contraseña incorrectos.";
  if (message.includes("Email not confirmed")) return "Todavía no confirmaste tu correo. Revisá tu bandeja de entrada.";
  return "No se pudo iniciar sesión. Intentá de nuevo.";
}

export default function BienvenidaPage() {
  const router = useRouter();

  // Si ya hay sesión (o Google acaba de redirigir de vuelta con una), entra directo a Hoy.
  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) router.replace("/hoy");
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) router.replace("/hoy");
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [router]);

  async function handleLogin(email: string, password: string) {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(mapLoginError(error.message));
    router.replace("/hoy");
  }

  async function handleGoogleSignIn() {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/bienvenida` },
    });
    if (error) throw new Error("No se pudo continuar con Google. Probá de nuevo.");
    // sin error, el navegador ya está siendo redirigido a Google.
  }

  return (
    <BienvenidaScreen
      onLogin={handleLogin}
      onGoogleSignIn={handleGoogleSignIn}
      forgotPasswordHref="/recuperar-contrasena"
      createAccountHref="/registro"
      termsHref="/terminos"
      privacyHref="/privacidad"
    />
  );
}
