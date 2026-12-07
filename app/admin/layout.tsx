import { requireRole } from "@/lib/auth";

/** Toda la zona /admin exige rango Gran Maestre. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireRole(["admin"], "/admin");
  return children;
}
