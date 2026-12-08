import type { Metadata } from "next";
import { requireRole } from "@/lib/auth";

/** Zona privada: no indexar en buscadores. */
export const metadata: Metadata = {
  robots: { index: false, follow: false, nocache: true },
};

/** Toda la zona /director exige Director (o admin). */
export default async function DirectorLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["director"], "/director");
  return children;
}
