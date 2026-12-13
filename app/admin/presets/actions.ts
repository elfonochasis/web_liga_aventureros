"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, num, str, withMsg } from "@/lib/format";
import type { LeagueEquipmentPackItem } from "@/lib/types";
import { leagueFields } from "@/lib/leagues/form-fields";

function parseItems(raw: string | null): LeagueEquipmentPackItem[] {
  if (!raw?.trim()) return [];
  try {
    const v = JSON.parse(raw) as unknown;
    if (!Array.isArray(v)) return [];
    return v
      .map((row) => {
        const r = row as Record<string, unknown>;
        return {
          catalog_id: typeof r.catalog_id === "string" ? r.catalog_id : null,
          name: String(r.name ?? ""),
          kind: String(r.kind ?? "gear"),
          qty: typeof r.qty === "number" ? r.qty : 1,
          equipped: !!r.equipped,
        };
      })
      .filter((r) => r.name);
  } catch {
    return [];
  }
}

/** Guarda la liga actual como preset reutilizable. */
export async function saveLeagueAsPreset(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const leagueId = str(fd, "league_id")!;
  const back = `/admin/ligas/${leagueId}`;
  const name = str(fd, "preset_name");
  if (!name) redirect(withMsg(back, "err", "Pon un nombre al preset."));

  const { data: league } = await supabase.from("leagues").select("*").eq("id", leagueId).maybeSingle();
  if (!league) redirect(withMsg(back, "err", "Liga no encontrada."));

  const {
    id: _id,
    slug: _slug,
    created_at: _c,
    created_by: _cb,
    name: _n,
    banner_url: _b,
    ...rest
  } = league as Record<string, unknown>;

  const { error } = await supabase.from("league_presets").insert({
    name,
    description: str(fd, "preset_description"),
    game_system: league.game_system,
    payload: rest,
    is_system: false,
    active: true,
    sort_index: 100,
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath("/admin/ligas");
  revalidatePath("/admin/presets/ligas");
  redirect(withMsg(back, "ok", "Preset de liga guardado."));
}

/** Payload JSON de preset (sin identidad visual de la liga). */
function leaguePresetPayload(fd: FormData) {
  const f = leagueFields(fd);
  const { name: _n, tagline: _t, banner_url: _b, ...payload } = f;
  return payload;
}

/** Crea o actualiza una plantilla de liga reutilizable. */
export async function upsertLeaguePreset(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const back = str(fd, "back") || "/admin/presets/ligas";
  const id = str(fd, "preset_id");
  const name = str(fd, "name");
  if (!name) redirect(withMsg(back, "err", "La plantilla necesita un nombre."));
  const payload = leaguePresetPayload(fd);

  const row = {
    name,
    description: str(fd, "description"),
    game_system: payload.game_system,
    payload,
    active: fd.get("active") !== "false",
    sort_index: Math.round(num(fd, "sort_index", 0)),
  };

  const { error } = id
    ? await supabase.from("league_presets").update(row).eq("id", id)
    : await supabase.from("league_presets").insert({ ...row, is_system: false });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  revalidatePath("/admin/ligas");
  redirect(withMsg(back, "ok", id ? "Plantilla actualizada." : "Plantilla creada."));
}

/** Borra una plantilla de liga (no las del sistema). */
export async function deleteLeaguePreset(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const back = str(fd, "back") || "/admin/presets/ligas";
  const id = str(fd, "preset_id");
  if (!id) redirect(withMsg(back, "err", "Plantilla no encontrada."));

  const { data: row } = await supabase.from("league_presets").select("is_system").eq("id", id).maybeSingle();
  if (!row) redirect(withMsg(back, "err", "Plantilla no encontrada."));
  if (row.is_system) redirect(withMsg(back, "err", "No se puede borrar una plantilla del sistema."));

  const { error } = await supabase.from("league_presets").delete().eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  revalidatePath("/admin/ligas");
  redirect(withMsg(back, "ok", "Plantilla eliminada."));
}

/** Crea o actualiza un preset de pack de equipo. */
export async function upsertPackPreset(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const back = str(fd, "back") || "/admin/presets/packs";
  const id = str(fd, "preset_id");
  const name = str(fd, "name");
  if (!name) redirect(withMsg(back, "err", "El kit necesita un nombre."));
  const classRaw = str(fd, "class_ids");
  const class_ids = classRaw
    ? classRaw
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
    : null;

  const row = {
    name,
    description: str(fd, "description"),
    game_system: str(fd, "game_system") === "cronicas" ? "cronicas" : "aventuras",
    gold: Math.max(0, Math.round(num(fd, "gold"))),
    items: parseItems(str(fd, "items_json")),
    class_ids: class_ids?.length ? class_ids : null,
    active: fd.get("active") !== "false",
    sort_index: Math.round(num(fd, "sort_index", 0)),
  };

  const { error } = id
    ? await supabase.from("equipment_pack_presets").update(row).eq("id", id)
    : await supabase.from("equipment_pack_presets").insert(row);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  revalidatePath("/admin/ligas");
  redirect(withMsg(back, "ok", id ? "Kit actualizado." : "Kit creado."));
}

/** Aplica un preset de pack a un pack de liga (crea pack nuevo). */
export async function applyPackPresetToLeague(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const leagueId = str(fd, "league_id")!;
  const presetId = str(fd, "preset_id");
  const back = `/admin/ligas/${leagueId}#packs`;
  if (!presetId) redirect(withMsg(back, "err", "Elige un kit preset."));

  const { data: preset } = await supabase
    .from("equipment_pack_presets")
    .select("*")
    .eq("id", presetId)
    .maybeSingle();
  if (!preset) redirect(withMsg(back, "err", "Preset no encontrado."));

  const { error } = await supabase.from("league_equipment_packs").insert({
    league_id: leagueId,
    name: preset.name,
    description: preset.description,
    gold: preset.gold,
    items: preset.items,
    class_ids: preset.class_ids,
    active: true,
    sort_index: preset.sort_index ?? 0,
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(`/admin/ligas/${leagueId}`);
  redirect(withMsg(back, "ok", `Pack «${preset.name}» añadido desde preset.`));
}
