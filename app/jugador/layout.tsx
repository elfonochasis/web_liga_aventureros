import { requireRole } from "@/lib/auth";

/** Zona /jugador: cualquier usuario autenticado con perfil. */
export default async function JugadorLayout({ children }: { children: React.ReactNode }) {
  await requireRole("any", "/jugador");
  return children;
}