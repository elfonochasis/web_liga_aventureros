"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, num, str, withMsg } from "@/lib/format";
import { resolveGameSystem } from "@/lib/rules";

const HOME = "/jugador";

function heroFields(fd: FormData) {
  return {
    name: str(fd, "name"),
    ancestry: str(fd, "ancestry"),
    class: str(fd, "class"),
    alignment: str(fd, "alignment"),
    portrait_url: str(fd, "portrait_url"),
    backstory: str(fd, "backstory"),
    group_id: str(fd, "group_id"),
    deity: str(fd, "deity"),
    appearance: str(fd, "appearance"),
    game_system: resolveGameSystem(str(fd, "game_system")),
    attr_str: Math.round(num(fd, "attr_str", 10)),
    attr_dex: Math.round(num(fd, "attr_dex", 10)),
    attr_con: Math.round(num(fd, "attr_con", 10)),
    attr_int: Math.round(num(fd, "attr_int", 10)),
    attr_wis: Math.round(num(fd, "attr_wis", 10)),
    attr_cha: Math.round(num(fd, "attr_cha", 10)),
    hp: Math.max(0, Math.round(num(fd, "hp", 1))),
    hp_max: Math.max(0, Math.round(num(fd, "hp_max", 1))),
    ac: str(fd, "ac") ? Math.round(num(fd, "ac")) : null,
    gold: Math.max(0, num(fd, "gold", 0)),
  };
}

function parseJsonArray<T>(raw: string | null): T[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw) as unknown;
    return Array.isArray(v) ? (v as T[]) : [];
  } catch {
    return [];
  }
}

/** Creación completa desde el asistente (ficha + inventario + conjuros). */
export async function createHeroFull(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const fields = heroFields(fd);
  if (!fields.name) redirect(withMsg(`${HOME}/heroes/nuevo`, "err", "Todo héroe necesita un nombre."));

  let sheet: Record<string, unknown> = {};
  try {
    sheet = JSON.parse(str(fd, "sheet") || "{}") as Record<string, unknown>;
  } catch {
    sheet = {};
  }

  const { data, error } = await supabase
    .from("heroes")
    .insert({ ...fields, owner_id: user.id, sheet, xp: 0 })
    .select("id")
    .single();
  if (error) redirect(withMsg(`${HOME}/heroes/nuevo`, "err", humanError(error.message)));

  const inv = parseJsonArray<{
    catalog_id?: string;
    name: string;
    kind: string;
    qty?: number;
    equipped?: boolean;
    stats?: Record<string, unknown>;
  }>(str(fd, "inventory_json"));
  if (inv.length) {
    await supabase.from("hero_inventory").insert(
      inv.map((row) => ({
        hero_id: data.id,
        catalog_id: row.catalog_id ?? null,
        name: row.name,
        kind: row.kind,
        qty: row.qty ?? 1,
        equipped: !!row.equipped,
        stats: row.stats ?? {},
      })),
    );
  }

  const spells = parseJsonArray<{ catalog_id: string; prepared?: boolean }>(str(fd, "spells_json"));
  if (spells.length) {
    await supabase.from("hero_spells").insert(
      spells.map((s) => ({
        hero_id: data.id,
        catalog_id: s.catalog_id,
        prepared: !!s.prepared,
      })),
    );
  }

  const { recordActivity } = await import("@/lib/social");
  await recordActivity(supabase, {
    kind: "hero_created",
    entity_type: "hero",
    entity_id: data.id,
    actor_id: user.id,
    title: `${fields.name} forjado`,
    summary: [fields.ancestry, fields.class].filter(Boolean).join(" · ") || null,
    url_path: `/heroes/${data.id}`,
  });

  revalidatePath(HOME);
  revalidatePath("/gestas");
  redirect(
    withMsg(
      `${HOME}/heroes/${data.id}`,
      "ok",
      `${fields.name} ha sido forjado. Tu director debe validarlo antes de su primera misión.`,
    ),
  );
}

/** @deprecated Preferir /jugador/heroes/nuevo */
export async function createHero(fd: FormData) {
  return createHeroFull(fd);
}

export async function updateHero(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${id}`;
  const fields = heroFields(fd);
  if (!fields.name) redirect(withMsg(back, "err", "El nombre no puede quedar en blanco."));
  const { error } = await supabase.from("heroes").update(fields).eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Hoja de personaje actualizada."));
}

export async function addInventoryItem(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const heroId = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${heroId}`;
  const catalogId = str(fd, "catalog_id");
  let name = str(fd, "name");
  let kind = str(fd, "kind") || "custom";
  if (catalogId) {
    const { data: hero } = await supabase.from("heroes").select("game_system").eq("id", heroId).maybeSingle();
    const { findItem } = await import("@/lib/rules");
    const item = findItem(hero?.game_system, catalogId);
    if (item) {
      name = item.name;
      kind = item.kind;
    }
  }
  if (!name) redirect(withMsg(back, "err", "Elige un objeto del catálogo o escribe un nombre."));
  const { error } = await supabase.from("hero_inventory").insert({
    hero_id: heroId,
    catalog_id: catalogId,
    name,
    kind,
    qty: Math.max(1, Math.round(num(fd, "qty", 1))),
    equipped: !!fd.get("equipped"),
    notes: str(fd, "notes"),
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Objeto añadido al inventario."));
}

export async function toggleInventoryEquipped(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const heroId = str(fd, "hero_id")!;
  const itemId = str(fd, "item_id")!;
  const equipped = str(fd, "equipped") === "1";
  await supabase.from("hero_inventory").update({ equipped }).eq("id", itemId).eq("hero_id", heroId);
  revalidatePath(`${HOME}/heroes/${heroId}`);
  redirect(withMsg(`${HOME}/heroes/${heroId}`, "ok", equipped ? "Equipado." : "Guardado en la mochila."));
}

export async function removeInventoryItem(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const heroId = str(fd, "hero_id")!;
  await supabase.from("hero_inventory").delete().eq("id", str(fd, "item_id")!).eq("hero_id", heroId);
  revalidatePath(`${HOME}/heroes/${heroId}`);
  redirect(withMsg(`${HOME}/heroes/${heroId}`, "ok", "Objeto retirado."));
}

export async function toggleHeroSpell(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const heroId = str(fd, "hero_id")!;
  const catalogId = str(fd, "catalog_id")!;
  const back = `${HOME}/heroes/${heroId}`;
  const known = str(fd, "known") === "1";
  if (known) {
    const { error } = await supabase.from("hero_spells").upsert(
      { hero_id: heroId, catalog_id: catalogId, prepared: str(fd, "prepared") === "1" },
      { onConflict: "hero_id,catalog_id" },
    );
    if (error) redirect(withMsg(back, "err", humanError(error.message)));
  } else {
    await supabase.from("hero_spells").delete().eq("hero_id", heroId).eq("catalog_id", catalogId);
  }
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Libro de conjuros actualizado."));
}

export async function setEpitaph(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${id}`;
  const { error } = await supabase
    .from("heroes")
    .update({ epitaph: str(fd, "epitaph"), portrait_url: str(fd, "portrait_url"), backstory: str(fd, "backstory") })
    .eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath("/cementerio");
  redirect(withMsg(back, "ok", "Las palabras han sido grabadas en la piedra."));
}

export async function retireHero(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error } = await supabase.from("heroes").update({ status: "retirado" }).eq("id", id).eq("status", "activo");
  if (error) redirect(withMsg(`${HOME}/heroes/${id}`, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "Tu héroe cuelga la espada. Que disfrute de su retiro en la taberna."));
}

export async function unretireHero(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error } = await supabase.from("heroes").update({ status: "activo", retired_at: null }).eq("id", id).eq("status", "retirado");
  if (error) redirect(withMsg(`${HOME}/heroes/${id}`, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(`${HOME}/heroes/${id}`, "ok", "¡El viejo aventurero vuelve a los caminos!"));
}

export async function deleteHero(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error, count } = await supabase.from("heroes").delete({ count: "exact" }).eq("id", id);
  if (error || !count) redirect(withMsg(`${HOME}/heroes/${id}`, "err", error ? humanError(error.message) : "Solo puedes borrar héroes que aún no han sido validados."));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "El héroe ha sido borrado de los registros."));
}

export async function joinGroup(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const code = str(fd, "code");
  if (!code) redirect(withMsg(HOME, "err", "Introduce el código que te ha dado tu director."));
  const { error } = await supabase.rpc("join_group", { invite_code: code });
  if (error) redirect(withMsg(HOME, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "Te has unido a la compañía. Ya puedes asignarle tus héroes."));
}

export async function leaveGroup(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const gid = str(fd, "group_id")!;
  const { error } = await supabase.from("group_members").delete().eq("group_id", gid).eq("player_id", user.id);
  if (error) redirect(withMsg(HOME, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "Has abandonado la compañía."));
}

export async function updateProfile(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const display_name = str(fd, "display_name");
  if (!display_name) redirect(withMsg(HOME, "err", "Tu nombre no puede quedar en blanco."));
  const { error } = await supabase
    .from("profiles")
    .update({ display_name, bio: str(fd, "bio"), avatar_url: str(fd, "avatar_url") })
    .eq("id", user.id);
  if (error) redirect(withMsg(HOME, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  redirect(withMsg(HOME, "ok", "Perfil actualizado."));
}

/** Solicita el rango de Director de Juego (solo aventureros sin solicitud pendiente). */
export async function requestDirector(fd: FormData) {
  const { supabase, user, profile } = await requireRole("any", HOME);
  if (profile.role !== "jugador") {
    redirect(withMsg(HOME, "err", "Solo un aventurero puede solicitar el rango de Director."));
  }
  const motivation = str(fd, "motivation");
  const note = motivation && motivation.length > 500 ? motivation.slice(0, 500) : motivation;
  const { error } = await supabase.from("director_requests").insert({
    user_id: user.id,
    motivation: note,
    status: "pendiente",
  });
  if (error) {
    if (/unique|duplicate/i.test(error.message)) {
      redirect(withMsg(HOME, "err", "Ya tienes una solicitud pendiente ante el Gran Maestre."));
    }
    if (/relation|does not exist|schema cache/i.test(error.message)) {
      redirect(withMsg(HOME, "err", "El Consejo aún no tiene el libro de solicitudes. Falta aplicar la migración director_requests en Supabase."));
    }
    redirect(withMsg(HOME, "err", humanError(error.message)));
  }
  revalidatePath(HOME);
  revalidatePath("/admin");
  revalidatePath("/admin/usuarios");
  redirect(withMsg(HOME, "ok", "Solicitud enviada. Aparecerá en el Salón del Consejo para que el Gran Maestre decida."));
}
