import { cookies } from "next/headers";
import { getViewer } from "@/lib/auth";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import { fmtNum, roleLabel } from "@/lib/format";
import { parseViewMode, VIEW_MODE_COOKIE, type ViewMode } from "@/lib/view-mode";
import { AccountCorner } from "./AccountCorner";
import { HudBar, type HudLink } from "./HudBar";
import type { UserMenuLink } from "./UserMenu";

function compact(n: number) {
  if (n >= 1_000_000) return `${fmtNum(n / 1_000_000, 1)}M`;
  if (n >= 10_000) return `${fmtNum(n / 1000, 0)}k`;
  return fmtNum(n);
}

type StatRow = { enemies_defeated: number; xp_gained: number };

function sumTotals(rows: StatRow[] | null | undefined) {
  return (rows ?? []).reduce((t, r) => ({ e: t.e + Number(r.enemies_defeated), x: t.x + Number(r.xp_gained) }), { e: 0, x: 0 });
}

/** Totales de toda la Liga para los orbes: públicos, iguales para todos → caché. */
const getLeagueTotals = cachedPublic("hud-league-totals", async () => {
  const { data } = await publicClient().from("group_league_stats").select("enemies_defeated, xp_gained");
  return sumTotals(data as StatRow[] | null);
});

/** Consola inferior + chrome de cuenta (esquina superior). */
export async function Hud() {
  const { supabase, profile } = await getViewer();
  const jar = await cookies();
  const canDirector = profile?.role === "director" || profile?.role === "admin";
  const viewMode: ViewMode = parseViewMode(jar.get(VIEW_MODE_COOKIE)?.value, !!canDirector);

  // Orbes: cifras propias si el aventurero ya tiene gestas; si no (visitante o
  // recién llegado), los totales de la Liga (cacheados). Nunca un orbe a cero sin sentido.
  // Rendimiento: todo en paralelo (antes: héroes → stats → avisos, en cascada).
  const [leagueTotals, personalTotals, unreadNotifs] = await Promise.all([
    getLeagueTotals(),
    profile
      ? supabase
          .from("heroes")
          .select("id")
          .eq("owner_id", profile.id)
          .then(async ({ data: myHeroes }) => {
            const heroIds = (myHeroes ?? []).map((h) => h.id as string);
            if (heroIds.length === 0) return { e: 0, x: 0 };
            const { data } = await supabase
              .from("hero_league_stats")
              .select("enemies_defeated, xp_gained")
              .in("hero_id", heroIds);
            return sumTotals(data);
          })
      : Promise.resolve({ e: 0, x: 0 }),
    profile
      ? supabase
          .from("notifications")
          .select("id", { count: "exact", head: true })
          .eq("user_id", profile.id)
          .is("read_at", null)
          .then(({ count, error }) => (error ? 0 : count ?? 0))
      : Promise.resolve(0),
  ]);
  const personal = personalTotals.e + personalTotals.x > 0;
  const totals = personal ? personalTotals : leagueTotals;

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
    <>
      <AccountCorner user={user} unreadNotifs={unreadNotifs} viewMode={canDirector ? viewMode : null} />
      <HudBar
        lobbyLeft={lobbyLeft}
        right={right}
        idle={idle}
        orbs={{
          left: {
            value: compact(totals.e),
            label: personal ? "Tus enemigos" : "Enemigos",
            hint: personal ? "Enemigos abatidos por tus héroes" : "Enemigos abatidos en toda la Liga",
          },
          right: {
            value: compact(totals.x),
            label: personal ? "Tu XP" : "XP",
            hint: personal ? "Experiencia ganada por tus héroes" : "Experiencia ganada en toda la Liga",
          },
        }}
      />
    </>
  );
}
