"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, num, str, withMsg } from "@/lib/format";
import type { LeagueEquipmentPackItem } from "@/lib/types";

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

/** Crea o actualiza un pack de equipo de la liga. */
export async function upsertEquipmentPack(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const leagueId = str(fd, "league_id")!;
  const back = `/admin/ligas/${leagueId}#packs`;
  const id = str(fd, "pack_id");
  const name = str(fd, "name");
  if (!name) redirect(withMsg(back, "err", "El pack necesita un nombre."));

  const classRaw = str(fd, "class_ids");
  const class_ids = classRaw
    ? classRaw
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
    : null;

  const row = {
    league_id: leagueId,
    name,
    description: str(fd, "description"),
    gold: Math.max(0, Math.round(num(fd, "gold"))),
    items: parseItems(str(fd, "items_json")),
    class_ids: class_ids?.length ? class_ids : null,
    sort_index: Math.round(num(fd, "sort_index", 0)),
  };

  // `active` solo si viene explícito; al editar sin campo no se reactiva el pack.
  const activeRaw = fd.get("active");
  const hasActive = activeRaw === "true" || activeRaw === "false";

  const { error } = id
    ? await supabase
        .from("league_equipment_packs")
        .update(hasActive ? { ...row, active: activeRaw === "true" } : row)
        .eq("id", id)
    : await supabase
        .from("league_equipment_packs")
        .insert({ ...row, active: hasActive ? activeRaw === "true" : true });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(`/admin/ligas/${leagueId}`);
  redirect(withMsg(back, "ok", id ? "Pack actualizado." : "Pack creado."));
}

export async function setPackActive(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const leagueId = str(fd, "league_id")!;
  const back = `/admin/ligas/${leagueId}#packs`;
  const { error } = await supabase
    .from("league_equipment_packs")
    .update({ active: fd.get("active") === "true" })
    .eq("id", str(fd, "pack_id")!);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(`/admin/ligas/${leagueId}`);
  redirect(withMsg(back, "ok", "Pack actualizado."));
}

/** Añade un ítem de catálogo al JSON de un pack (formulario simple). */
export async function addCatalogItemToPack(fd: FormData) {
  const { supabase } = await requireRole(["admin"], "/admin");
  const leagueId = str(fd, "league_id")!;
  const packId = str(fd, "pack_id")!;
  const catalogId = str(fd, "catalog_item_id");
  const back = `/admin/ligas/${leagueId}#packs`;
  if (!catalogId) redirect(withMsg(back, "err", "Elige un objeto."));

  const [{ data: pack }, { data: item }] = await Promise.all([
    supabase.from("league_equipment_packs").select("*").eq("id", packId).maybeSingle(),
    supabase.from("rule_items").select("id, name, kind").eq("id", catalogId).maybeSingle(),
  ]);
  if (!pack || !item) redirect(withMsg(back, "err", "Pack u objeto no encontrado."));

  const items = Array.isArray(pack.items) ? [...(pack.items as LeagueEquipmentPackItem[])] : [];
  items.push({ catalog_id: item.id, name: item.name, kind: item.kind, qty: 1, equipped: item.kind === "weapon" || item.kind === "armor" });

  const { error } = await supabase.from("league_equipment_packs").update({ items }).eq("id", packId);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(`/admin/ligas/${leagueId}`);
  redirect(withMsg(back, "ok", `${item.name} añadido al pack.`));
}
