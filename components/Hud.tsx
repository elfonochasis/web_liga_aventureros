import { getViewer } from "@/lib/auth";
import { fmtNum, roleLabel } from "@/lib/format";
import { HudBar, type HudLink } from "./HudBar";

function compact(n: number) {
  if (n >= 1_000_000) return `${fmtNum(n / 1_000_000, 1)}M`;
  if (n >= 10_000) return `${fmtNum(n / 1000, 0)}k`;
  return fmtNum(n);
}

/** Carga datos de sesión y totales, y pinta la consola inferior. */
export async function Hud() {
  const { supabase, profile } = await getViewer();
  const { data } = await supabase.from("hero_league_stats").select("enemies_defeated, xp_gained");
  const totals = (data ?? []).reduce(
    (t: { e: number; x: number }, r: { enemies_defeated: number; xp_gained: number }) => ({
      e: t.e + Number(r.enemies_defeated),
      x: t.x + Number(r.xp_gained),
    }),
    { e: 0, x: 0 },
  );

  const left: HudLink[] = [
    { href: "/", label: "Taberna", icon: "beer-stein", title: "La Taberna", text: "Portada de la Liga y últimas noticias" },
    { href: "/ligas", label: "Ligas", icon: "knight-banner", title: "Ligas", text: "Convocatorias, reglas, aventuras y premios" },
    { href: "/rankings", label: "Fama", icon: "laurels-trophy", title: "Salón de la Fama", text: "Clasificación de compañías y héroes" },
    { href: "/companias", label: "Mesas", icon: "swords-emblem", title: "Compañías", text: "Mesas por toda la geografía de la Marca" },
    { href: "/reclutamiento", label: "Recluta", icon: "three-friends", title: "Reclutamiento", text: "Tablón: mesas y jugadores buscando partida" },
    { href: "/gestas", label: "Gestas", icon: "scroll-quill", title: "Muro de gestas", text: "Informes validados y hazañas compartidas" },
    { href: "/cronicas", label: "Crónicas", icon: "scroll-unfurled", title: "Crónicas", text: "La historia de la Liga, capítulo a capítulo" },
  ];

  const right: HudLink[] = [
    { href: "/cementerio", label: "Caídos", icon: "tombstone", title: "Cementerio", text: "Aquí descansan los héroes caídos" },
  ];
  if (profile) {
    right.push({ href: "/jugador", label: "Héroes", icon: "visored-helm", title: "Mis héroes", text: "Tus personajes, tus compañías y tu perfil" });
    if (profile.role === "director" || profile.role === "admin") {
      right.push({ href: "/director", label: "Mesa", icon: "rolling-dices", title: "Mesa del Director", text: "Compañías, validaciones e informes de misión" });
    }
    if (profile.role === "admin") {
      right.push({ href: "/admin", label: "Consejo", icon: "crown", title: "Consejo", text: "Ligas, usuarios, informes y crónicas" });
    }
    right.push({ href: "/auth/signout", label: "Salir", icon: "exit-door", title: "Salir", text: `Cerrar la sesión de ${profile.display_name}`, post: true });
  } else {
    right.push({ href: "/login", label: "Entrar", icon: "entry-door", title: "Entrar", text: "Identifícate para gestionar tus héroes" });
    right.push({ href: "/registro", label: "Unirse", icon: "quill-ink", title: "Unirse a la Liga", text: "Crea tu cuenta de aventurero" });
  }

  const idle = profile
    ? { title: profile.display_name, text: roleLabel[profile.role] }
    : { title: "La Marca del Este", text: "Liga · Aventuras y Crónicas" };

  return (
    <HudBar
      left={left}
      right={right}
      idle={idle}
      orbs={{
        left: { value: compact(totals.e), label: "Enemigos (liga)" },
        right: { value: compact(totals.x), label: "XP (liga)" },
      }}
    />
  );
}
