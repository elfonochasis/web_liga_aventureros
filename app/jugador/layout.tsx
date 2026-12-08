import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";

/** Zona privada: no indexar en buscadores. */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/** Zona /jugador: cualquier usuario autenticado con perfil. */
export default async function JugadorLayout({ children }: { children: React.ReactNode }) {
  await requireRole("any", "/jugador");
  return children;
}