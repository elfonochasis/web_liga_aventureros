/**
 * Parseo de FormData de liga (create/update/presets).
 * Fuera de "use server" para poder exportarse sin ser Server Action.
 */
import { num, str } from "@/lib/format";
import { resolveGameSystem } from "@/lib/rules";

function csvList(raw: string | null): string[] | null {
  if (!raw?.trim()) return null;
  const list = raw
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
  return list.length ? list : null;
}

/** Campos de liga parseados desde FormData (create/update y presets). */
export function leagueFields(fd: FormData) {
  const status = str(fd, "status");
  const format = str(fd, "format") === "oneshot" ? "oneshot" : "temporada";
  const methodRaw = fd.getAll("attr_methods").flatMap((v) =>
    typeof v === "string" ? v.split(",") : [],
  );
  const attr_methods = [...new Set(methodRaw.map((m) => m.trim()).filter((m) => m === "3d6" || m === "4d6"))];
  const starting = Math.max(1, Math.round(num(fd, "starting_level", 1)));
  const maxLevel = str(fd, "max_level") ? Math.round(num(fd, "max_level")) : null;
  return {
    name: str(fd, "name"),
    tagline: str(fd, "tagline"),
    description: str(fd, "description"),
    game_system: resolveGameSystem(str(fd, "game_system")),
    rules: str(fd, "rules"),
    hero_creation_guidelines: str(fd, "hero_creation_guidelines"),
    periodicity: str(fd, "periodicity"),
    prizes: str(fd, "prizes"),
    banner_url: str(fd, "banner_url"),
    starting_level: maxLevel != null ? Math.min(starting, maxLevel) : starting,
    max_level: maxLevel,
    starts_on: str(fd, "starts_on"),
    ends_on: str(fd, "ends_on"),
    status: (["borrador", "inscripcion", "en_curso", "finalizada"].includes(status ?? "")
      ? status
      : "borrador") as string,
    format,
    max_groups: str(fd, "max_groups") ? Math.round(num(fd, "max_groups")) : null,
    min_heroes_per_group: str(fd, "min_heroes_per_group")
      ? Math.round(num(fd, "min_heroes_per_group"))
      : null,
    max_heroes_per_group: str(fd, "max_heroes_per_group")
      ? Math.round(num(fd, "max_heroes_per_group"))
      : null,
    registration_closes_on: str(fd, "registration_closes_on"),
    allow_late_join: fd.get("allow_late_join") === "1" || fd.get("allow_late_join") === "on",
    require_validated_heroes:
      fd.get("require_validated_heroes") === "1" || fd.get("require_validated_heroes") === "on",
    allow_external_heroes:
      fd.get("allow_external_heroes") === "1" || fd.get("allow_external_heroes") === "on",
    allowed_class_ids: csvList(str(fd, "allowed_class_ids")),
    allowed_species_ids: csvList(str(fd, "allowed_species_ids")),
    allowed_alignments: csvList(str(fd, "allowed_alignments")),
    attr_methods: attr_methods.length ? attr_methods : ["3d6", "4d6"],
    equipment_mode: str(fd, "equipment_mode") === "packs" ? "packs" : "free",
    scoring_notes: str(fd, "scoring_notes"),
    points_per_enemy: num(fd, "points_per_enemy", 1),
    points_per_gold: num(fd, "points_per_gold", 0.01),
    points_per_xp: num(fd, "points_per_xp", 0.01),
    points_per_mission: num(fd, "points_per_mission", 10),
    death_penalty: num(fd, "death_penalty", 25),
    shop_enabled: fd.get("shop_enabled") === "1" || fd.get("shop_enabled") === "on",
    shop_buy_rate: num(fd, "shop_buy_rate", 1),
    shop_sell_rate: Math.min(num(fd, "shop_sell_rate", 0.5), num(fd, "shop_buy_rate", 1) * 0.99),
    shop_buy_variance_pct: num(fd, "shop_buy_variance_pct", 10),
    shop_sell_variance_pct: num(fd, "shop_sell_variance_pct", 10),
  };
}
