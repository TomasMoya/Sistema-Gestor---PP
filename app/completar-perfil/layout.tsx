import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Completa tu perfil · Hoy",
};

export default function CompletarPerfilLayout({ children }: { children: ReactNode }) {
  return children;
}
