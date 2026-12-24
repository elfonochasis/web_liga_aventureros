import Link from "next/link";
import { getViewer } from "@/lib/auth";

export type AdminAction = {
  href: string;
  label: string;
  variant?: "" | "btn-blood" | "btn-ghost" | "btn-mana";
};

/**
 * Barra de acciones del Consejo: solo visible para role admin.
 * Usar en páginas públicas para editar/crear sin pasar por el salón.
 */
export async function AdminActions({
  actions,
  label = "Consejo",
  className = "",
}: {
  actions: AdminAction[];
  label?: string;
  className?: string;
}) {
  if (!actions.length) return null;
  const { profile } = await getViewer();
  if (profile?.role !== "admin") return null;

  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${className}`}>
      <span className="label tracking-widest text-muted-strong">{label}</span>
      {actions.map((a) => {
        const primary = a.variant === "btn-blood" || a.variant === "btn-mana";
        return (
          <Link
            key={a.href + a.label}
            href={a.href}
            className={primary ? `btn btn-sm ${a.variant}` : "quiet-link"}
          >
            {a.label}
          </Link>
        );
      })}
    </div>
  );
}
