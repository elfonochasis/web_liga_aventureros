import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";

/** Zona privada: no indexar en buscadores. */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/** Toda la zona /admin exige rango Gran Maestre. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["admin"], "/admin");
  return children;
}
