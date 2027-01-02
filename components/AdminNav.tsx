import { createClient } from "@/lib/supabase/server";
import { Icon, type GameIconName } from "./Icon";
import { QuietTabs } from "./QuietTabs";

const links: { href: string; label: string; icon: GameIconName; badgeKey?: "directorRequests" }[] = [
  { href: "/admin", label: "Resumen", icon: "castle" },
  { href: "/admin/ligas", label: "Ligas y aventuras", icon: "knight-banner" },
  { href: "/admin/informes", label: "Informes", icon: "tied-scroll" },
  { href: "/admin/companias", label: "Compañías", icon: "swords-emblem" },
  { href: "/admin/heroes", label: "Héroes", icon: "visored-helm" },
  { href: "/admin/usuarios", label: "Usuarios", icon: "three-friends", badgeKey: "directorRequests" },
  { href: "/admin/cronicas", label: "Crónicas", icon: "quill-ink" },
  { href: "/admin/reglas", label: "Reglas", icon: "stone-tablet" },
];

/** Navegación de la organización; carga el contador de solicitudes de Director. */
export async function AdminNav({ current }: { current: string }) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("director_requests")
    .select("id", { count: "exact", head: true })
    .eq("status", "pendiente");
  const directorRequests = count ?? 0;

  return (
    <div className="admin-nav">
      <QuietTabs
        label="Administrar"
        items={links.map((l) => {
          const n = l.badgeKey === "directorRequests" ? directorRequests : 0;
          return {
            href: l.href,
            current: current === l.href,
            label: (
              <>
                <Icon name={l.icon} /> {l.label}
                {n > 0 && <span className="badge badge-mana ml-1">{n}</span>}
              </>
            ),
          };
        })}
      />
    </div>
  );
}
