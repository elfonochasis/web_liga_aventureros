import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Icon, type GameIconName } from "./Icon";

const links: { href: string; label: string; icon: GameIconName; badgeKey?: "directorRequests" }[] = [
  { href: "/admin", label: "Salón del Consejo", icon: "castle" },
  { href: "/admin/ligas", label: "Ligas y aventuras", icon: "knight-banner" },
  { href: "/admin/informes", label: "Informes", icon: "tied-scroll" },
  { href: "/admin/usuarios", label: "Usuarios", icon: "three-friends", badgeKey: "directorRequests" },
  { href: "/admin/cronicas", label: "Crónicas", icon: "quill-ink" },
  { href: "/admin/reglas", label: "Reglas", icon: "stone-tablet" },
];

/** Navegación del Consejo; carga el contador de solicitudes de Director. */
export async function AdminNav({ current }: { current: string }) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("director_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pendiente");
  const directorRequests = count ?? 0;

  return (
    <nav className="admin-nav" aria-label="Consejo">
      <div className="quiet-tabs">
        {links.map((l) => {
          const n = l.badgeKey === "directorRequests" ? directorRequests : 0;
          const on = current === l.href;
          return (
            <Link
              key={l.href}
              href={l.href}
              className={`quiet-tab ${on ? "is-active" : ""}`}
              aria-current={on ? "page" : undefined}
            >
              <Icon name={l.icon} /> {l.label}
              {n > 0 && <span className="badge badge-mana ml-1">{n}</span>}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
