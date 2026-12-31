import { cookies } from "next/headers";
import { getViewer } from "@/lib/auth";
import Image from "next/image";
import Link from "next/link";
import { SECTIONS } from "@/lib/sections";
import { DungeonCrumbs } from "./DungeonCrumbs";
import { DUNGEON_NAV_COOKIE, parseDungeonNav } from "@/lib/dungeon-nav";
import { SiteDungeonMap } from "./SiteDungeonMap";
import { roleLabel } from "@/lib/format";
import { AccountCorner } from "./AccountCorner";
import { HudBar, type HudLink } from "./HudBar";
import type { UserMenuLink } from "./UserMenu";

/** Cabecera superior (marca, secciones, cuenta) y barra de pestañas en móvil. */
export async function Hud() {
  const { supabase, profile } = await getViewer();
  const jar = await cookies();
  const canDirector = profile?.role === "director" || profile?.role === "admin";
  const dungeonNav = parseDungeonNav(jar.get(DUNGEON_NAV_COOKIE)?.value);

  const unreadNotifs = profile
    ? await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", profile.id)
        .is("read_at", null)
        .then(({ count, error }) => (error ? 0 : (count ?? 0)))
    : 0;

  // Tutorial vive en AccountCorner (escritorio) y en «Más» (móvil).
  const sec = (id: keyof typeof SECTIONS, icon: HudLink["icon"], match?: string[]): HudLink => ({
    href: SECTIONS[id].href,
    label: SECTIONS[id].label,
    icon,
    title: SECTIONS[id].label,
    text: SECTIONS[id].description,
    match,
  });
  const lobbyLeft: HudLink[] = [
    sec("inicio", "castle"),
    sec("ligas", "knight-banner"),
    sec("companias", "swords-emblem", ["/mesas", "/grupos", "/companias", "/reclutamiento"]),
    sec("clasificacion", "laurels-trophy", ["/fama", "/rankings", "/cementerio", "/heroes"]),
    sec("novedades", "scroll-unfurled", ["/cronicas", "/gestas"]),
  ];

  const right: HudLink[] = [];

  let user: {
    displayName: string;
    avatarUrl: string | null;
    roleLabel: string;
    links: UserMenuLink[];
  } | null = null;

  if (profile) {
    right.push(sec("misHeroes", "visored-helm"));
    if (canDirector) right.push(sec("dirigir", "rolling-dices"));
    if (profile.role === "admin") right.push(sec("administrar", "crown"));

    const links: UserMenuLink[] = [
      { href: "/cuenta#perfil", label: "Perfil y configuración" },
      { href: "/cuenta/notificaciones", label: "Notificaciones" },
      { href: "/tutorial", label: "Tutorial" },
      { href: "/cuenta#companias", label: "Mis compañías" },
      { href: "/cuenta#ligas", label: "Mis ligas" },
    ];
    if (canDirector) links.push({ href: "/director", label: SECTIONS.dirigir.label });
    if (profile.role === "admin") links.push({ href: "/admin", label: SECTIONS.administrar.label });
    links.push({ href: "/auth/signout", label: "Salir", post: true });

    user = {
      displayName: profile.display_name,
      avatarUrl: profile.avatar_url,
      roleLabel: roleLabel[profile.role],
      links,
    };
  } else {
    right.push({ href: "/login", label: "Entrar", icon: "entry-door", title: "Entrar", text: "Identifícate para gestionar tus héroes" });
    right.push({ href: "/registro", label: "Unirse a la Liga", icon: "quill-ink", title: "Unirse a la Liga", text: "Crea tu cuenta de aventurero", primary: true });
  }

  return (
    <>
    <header className="topbar">
      <Link href="/" className="topbar__brand" aria-label="La Liga de Aventureros · inicio">
        <Image src="/brand/logia-aventureros-tinta.webp" alt="" width={1024} height={484} className="topbar__logo" sizes="96px" priority />
        <span className="topbar__name">
          Liga de Aventureros
          <small>La Marca del Este</small>
        </span>
      </Link>
      <HudBar sections={lobbyLeft} personal={right} more={[sec("tutorial", "spell-book"), ...(profile ? [sec("cuenta", "quill-ink")] : [])]} />
      <AccountCorner user={user} unreadNotifs={unreadNotifs} />
    </header>
    {dungeonNav !== "off" && (
      <DungeonCrumbs mode={dungeonNav} loggedIn={!!profile}>
        <SiteDungeonMap access={{ todos: true, jugador: !!profile, director: canDirector, admin: profile?.role === "admin" }} />
      </DungeonCrumbs>
    )}
    </>
  );
}
