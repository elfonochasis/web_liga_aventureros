import { cookies } from "next/headers";
import { getViewer } from "@/lib/auth";
import Image from "next/image";
import Link from "next/link";
import { DungeonCrumbs } from "./DungeonCrumbs";
import { DUNGEON_NAV_COOKIE, parseDungeonNav } from "@/lib/dungeon-nav";
import { SiteDungeonMap } from "./SiteDungeonMap";
import { roleLabel } from "@/lib/format";
import { parseViewMode, VIEW_MODE_COOKIE, type ViewMode } from "@/lib/view-mode";
import { AccountCorner } from "./AccountCorner";
import { HudBar, type HudLink } from "./HudBar";
import type { UserMenuLink } from "./UserMenu";

/** Cabecera superior (marca, secciones, cuenta) y barra de pestañas en móvil. */
export async function Hud() {
  const { supabase, profile } = await getViewer();
  const jar = await cookies();
  const canDirector = profile?.role === "director" || profile?.role === "admin";
  const viewMode: ViewMode = parseViewMode(jar.get(VIEW_MODE_COOKIE)?.value, !!canDirector);
  const dungeonNav = parseDungeonNav(jar.get(DUNGEON_NAV_COOKIE)?.value);

  const unreadNotifs = profile
    ? await supabase
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", profile.id)
        .is("read_at", null)
        .then(({ count, error }) => (error ? 0 : (count ?? 0)))
    : 0;

  // Tutorial vive en AccountCorner; no repetirlo en la consola.
  const lobbyLeft: HudLink[] = [
    { href: "/", label: "Inicio", icon: "castle", title: "Inicio", text: "Portada de la Liga y últimas noticias" },
    { href: "/ligas", label: "Ligas", icon: "knight-banner", title: "Ligas", text: "Convocatorias y hub de cada liga" },
    { href: "/mesas", label: "Mesas", icon: "swords-emblem", title: "Mesas", text: "Directorio de compañías y tablón de recluta" },
    { href: "/fama", label: "Fama", icon: "laurels-trophy", title: "Salón de la Fama", text: "Clasificación y cementerio" },
    { href: "/cronicas", label: "Crónicas", icon: "scroll-unfurled", title: "Crónicas", text: "La historia de la Liga" },
    { href: "/gestas", label: "Gestas", icon: "scroll-quill", title: "Muro de gestas", text: "Informes validados y hazañas" },
  ];

  const right: HudLink[] = [];

  let user: {
    displayName: string;
    avatarUrl: string | null;
    roleLabel: string;
    links: UserMenuLink[];
  } | null = null;

  if (profile) {
    if (viewMode === "director" && canDirector) {
      right.push({
        href: "/director",
        label: "Mesa",
        icon: "rolling-dices",
        title: "Mesa del Director",
        text: "Compañías, validaciones e informes",
      });
      right.push({
        href: "/jugador",
        label: "Héroes",
        icon: "visored-helm",
        title: "Mis héroes",
        text: "Vista jugador de tus personajes",
      });
    } else {
      right.push({
        href: "/jugador",
        label: "Héroes",
        icon: "visored-helm",
        title: "Mis héroes",
        text: "Tus personajes y compañías",
      });
      if (canDirector) {
        right.push({
          href: "/director",
          label: "Mesa",
          icon: "rolling-dices",
          title: "Mesa del Director",
          text: "Cambiar a vista director con el interruptor",
        });
      }
    }
    if (profile.role === "admin") {
      right.push({
        href: "/admin",
        label: "Consejo",
        icon: "crown",
        title: "Consejo",
        text: "Ligas, usuarios, informes y crónicas",
      });
    }

    const links: UserMenuLink[] = [
      { href: "/cuenta#perfil", label: "Perfil y configuración" },
      { href: "/cuenta/notificaciones", label: "Notificaciones" },
      { href: "/jugador", label: "Mis héroes" },
      { href: "/tutorial", label: "Tutorial" },
      { href: "/cuenta#companias", label: "Mis compañías" },
      { href: "/cuenta#ligas", label: "Mis ligas" },
    ];
    if (canDirector) links.push({ href: "/director", label: "Mesa del Director" });
    if (profile.role === "admin") links.push({ href: "/admin", label: "Consejo" });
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
      <HudBar sections={lobbyLeft} personal={right} />
      <AccountCorner user={user} unreadNotifs={unreadNotifs} viewMode={canDirector ? viewMode : null} />
    </header>
    {dungeonNav !== "off" && (
      <DungeonCrumbs mode={dungeonNav} loggedIn={!!profile}>
        <SiteDungeonMap access={{ todos: true, jugador: !!profile, director: canDirector, admin: profile?.role === "admin" }} />
      </DungeonCrumbs>
    )}
    </>
  );
}
