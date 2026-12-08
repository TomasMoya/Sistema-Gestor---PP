"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RegistroScreen } from "@/components/bienvenida/RegistroScreen";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";

function mapSignUpError(message: string): string {
  if (message.includes("already registered") || message.includes("User already registered")) {
    return "Ese correo ya tiene una cuenta. Iniciá sesión en su lugar.";
  }
  return "No se pudo crear la cuenta. Intentá de nuevo.";
}

export default function RegistroPage() {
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

  async function handleSignUp(email: string, password: string) {
    const supabase = getSupabaseBrowserClient();
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw new Error(mapSignUpError(error.message));

    if (data.session) {
      router.replace("/hoy");
      return { needsEmailConfirmation: false };
    }
    return { needsEmailConfirmation: true };
  }

  async function handleGoogleSignIn() {
    const supabase = getSupabaseBrowserClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/bienvenida` },
    });
    if (error) throw new Error("No se pudo continuar con Google. Probá de nuevo.");
  }

  return (
    <RegistroScreen
      onSignUp={handleSignUp}
      onGoogleSignIn={handleGoogleSignIn}
      loginHref="/bienvenida"
      termsHref="/terminos"
      privacyHref="/privacidad"
    />
  );
}
