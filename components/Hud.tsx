import { cookies } from "next/headers";
import { getViewer } from "@/lib/auth";
import { fmtNum, roleLabel } from "@/lib/format";
import { parseViewMode, VIEW_MODE_COOKIE, type ViewMode } from "@/lib/view-mode";
import { HudBar, type HudLink } from "./HudBar";
import type { UserMenuLink } from "./UserMenu";

function compact(n: number) {
  if (n >= 1_000_000) return `${fmtNum(n / 1_000_000, 1)}M`;
  if (n >= 10_000) return `${fmtNum(n / 1000, 0)}k`;
  return fmtNum(n);
}

/** Carga datos de sesión y totales, y pinta la consola inferior. */
export async function Hud() {
  const { supabase, profile } = await getViewer();
  const jar = await cookies();
  const canDirector = profile?.role === "director" || profile?.role === "admin";
  const viewMode: ViewMode = parseViewMode(jar.get(VIEW_MODE_COOKIE)?.value, !!canDirector);

  let totals = { e: 0, x: 0 };
  if (profile) {
    const { data: myHeroes } = await supabase.from("heroes").select("id").eq("owner_id", profile.id);
    const heroIds = (myHeroes ?? []).map((h) => h.id as string);
    if (heroIds.length > 0) {
      const { data } = await supabase
        .from("hero_league_stats")
        .select("enemies_defeated, xp_gained")
        .in("hero_id", heroIds);
      totals = (data ?? []).reduce(
        (t: { e: number; x: number }, r: { enemies_defeated: number; xp_gained: number }) => ({
          e: t.e + Number(r.enemies_defeated),
          x: t.x + Number(r.xp_gained),
        }),
        { e: 0, x: 0 },
      );
    }
  }

  let unreadNotifs = 0;
  if (profile) {
    const { count, error: notifErr } = await supabase
      .from("notifications")
      .select("id", { count: "exact", head: true })
      .eq("user_id", profile.id)
      .is("read_at", null);
    if (!notifErr) unreadNotifs = count ?? 0;
  }

  // Recibidor (fuera de liga)
  const lobbyLeft: HudLink[] = [
    { href: "/", label: "Taberna", icon: "beer-stein", title: "La Taberna", text: "Portada de la Liga y últimas noticias" },
    { href: "/ligas", label: "Ligas", icon: "knight-banner", title: "Ligas", text: "Convocatorias y hub de cada liga" },
    { href: "/mesas", label: "Mesas", icon: "swords-emblem", title: "Mesas", text: "Directorio de compañías y tablón de recluta" },
    { href: "/fama", label: "Fama", icon: "laurels-trophy", title: "Salón de la Fama", text: "Clasificación y cementerio" },
    { href: "/cronicas", label: "Crónicas", icon: "scroll-unfurled", title: "Crónicas", text: "La historia de la Liga" },
    { href: "/gestas", label: "Gestas", icon: "scroll-quill", title: "Muro de gestas", text: "Informes validados y hazañas" },
    { href: "/tutorial", label: "Tutorial", icon: "spell-book", title: "Tutorial", text: "Pasos según tu rol en la Liga" },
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
    right.push({ href: "/registro", label: "Unirse", icon: "quill-ink", title: "Unirse a la Liga", text: "Crea tu cuenta de aventurero" });
  }

  const idle = profile
    ? {
        title: profile.display_name,
        text: canDirector
          ? `${roleLabel[profile.role]} · vista ${viewMode === "director" ? "Director" : "Jugador"}`
          : roleLabel[profile.role],
      }
    : { title: "La Marca del Este", text: "Liga · Aventuras y Crónicas" };

  return (
    <HudBar
      lobbyLeft={lobbyLeft}
      right={right}
      idle={idle}
      orbs={{
        left: { value: compact(totals.e), label: "Enemigos" },
        right: { value: compact(totals.x), label: "XP" },
      }}
      user={user}
      unreadNotifs={unreadNotifs}
      viewMode={canDirector ? viewMode : null}
    />
  );
}
