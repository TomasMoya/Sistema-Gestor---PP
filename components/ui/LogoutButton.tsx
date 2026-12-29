"use client";

import { useRouter } from "next/navigation";
import { clearMapCache } from "@/lib/repositories/map-repository";
import { getSupabaseBrowserClient } from "@/lib/supabase-browser";
import { IconButton } from "./IconButton";

/** Cierra la sesión actual y vuelve a Bienvenida. */
export function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();

  async function handleLogout() {
    const supabase = getSupabaseBrowserClient();
    await supabase.auth.signOut();
    clearMapCache();
    router.replace("/bienvenida");
  }

  return <IconButton icon="logout" ariaLabel="Cerrar sesión" onClick={handleLogout} className={className} />;
}
