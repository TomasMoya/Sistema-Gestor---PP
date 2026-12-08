import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Crear cuenta",
};

export default function RegistroLayout({ children }: { children: ReactNode }) {
  return children;
}
