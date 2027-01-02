import type { GameIconName } from "@/components/Icon";

/** Pestañas del hub de liga: una sola fuente para LeagueTabs (el HUD no las duplica). */
export const LEAGUE_TABS: { id: string; label: string; short: string; icon: GameIconName }[] = [
  { id: "resumen", label: "Resumen", short: "Resumen", icon: "castle" },
  { id: "aventuras", label: "Aventuras", short: "Aventuras", icon: "treasure-map" },
  { id: "clasificacion", label: "Clasificación", short: "Clasificación", icon: "podium" },
  { id: "gestas", label: "Informes", short: "Informes", icon: "sword-brandish" },
];

/** Destinos extra del hub: tienda si está abierta, y Forjar siempre (login si hace falta). */
export function leagueTabExtras(
  slug: string,
  shopEnabled: boolean,
  loggedIn: boolean,
): { href: string; label: string; icon: GameIconName }[] {
  const extras: { href: string; label: string; icon: GameIconName }[] = [];
  if (shopEnabled) extras.push({ href: `/ligas/${slug}/tienda`, label: "Tienda", icon: "open-treasure-chest" });
  const forge = `/jugador/heroes/nuevo?liga=${slug}`;
  extras.push({
    href: loggedIn ? forge : `/login?next=${encodeURIComponent(forge)}`,
    label: "Forjar",
    icon: "anvil-impact",
  });
  return extras;
}

export function resolveLeagueTab(raw: string | undefined): string {
  if (!raw || raw === "reglas" || raw === "heroes") return "resumen";
  return LEAGUE_TABS.some((t) => t.id === raw) ? raw : "resumen";
}
