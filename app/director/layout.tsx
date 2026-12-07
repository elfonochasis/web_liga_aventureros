import { requireRole } from "@/lib/auth";

/** Toda la zona /director exige Director (o admin). */
export default async function DirectorLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["director"], "/director");
  return children;
}
