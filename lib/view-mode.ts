/**
 * Vista HUD jugador/director (preferencia UI; no cambia profiles.role).
 */
export type ViewMode = "jugador" | "director";

export const VIEW_MODE_COOKIE = "liga_view_mode";

export function parseViewMode(raw: string | undefined | null, canDirector: boolean): ViewMode {
  if (!canDirector) return "jugador";
  return raw === "director" ? "director" : "jugador";
}
