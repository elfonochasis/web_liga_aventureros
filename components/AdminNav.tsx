import Link from "next/link";
import { Icon, type GameIconName } from "./Icon";

const links: { href: string; label: string; icon: GameIconName }[] = [
  { href: "/admin", label: "Salón del Consejo", icon: "castle" },
  { href: "/admin/ligas", label: "Ligas y aventuras", icon: "knight-banner" },
  { href: "/admin/informes", label: "Informes", icon: "tied-scroll" },
  { href: "/admin/usuarios", label: "Usuarios", icon: "three-friends" },
  { href: "/admin/cronicas", label: "Crónicas", icon: "quill-ink" },
];

export function AdminNav({ current }: { current: string }) {
  return (
    <nav className="mb-10 flex flex-wrap justify-center gap-2">
      {links.map((l) => (
        <Link key={l.href} href={l.href} className={`btn btn-sm ${current === l.href ? "btn-blood" : "btn-ghost"}`}>
          <Icon name={l.icon} /> {l.label}
        </Link>
      ))}
    </nav>
  );
}
