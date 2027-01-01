/**
 * Preferencia de la navegación por la mazmorra (migas de pan visuales). Se guarda en una cookie,
 * así que vale también sin cuenta; es por navegador, no por cuenta.
 */
export type DungeonNav = "franja" | "plano" | "off";

export const DUNGEON_NAV_COOKIE = "liga_mazmorra";

export const DUNGEON_NAV_OPTIONS: { value: DungeonNav; label: string; hint: string }[] = [
  { value: "franja", label: "Franja", hint: "El camino hasta la página, bajo la cabecera, con el plano a un clic." },
  { value: "plano", label: "Plano completo", hint: "La franja y, debajo, el plano de toda la mazmorra siempre abierto." },
  { value: "off", label: "Desactivada", hint: "Sin franja ni plano." },
];

export function parseDungeonNav(raw: string | undefined | null): DungeonNav {
  return raw === "plano" || raw === "off" ? raw : "franja";
}
