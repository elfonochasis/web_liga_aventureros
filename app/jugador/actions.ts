"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { formBack, humanError, num, str, withMsg } from "@/lib/format";
import { getClasses, getSpecies, resolveGameSystem } from "@/lib/rules";
import { buildStartingHeroStats } from "@/lib/leagues/starting-build";
import { checkHeroLeagueEligibility } from "@/lib/leagues/hero-eligibility";
import { assertHeroEligibleForGroup } from "@/lib/leagues/company-eligibility";
import {
  assertHeroEditableByOwner,
  HERO_FALLEN_MSG,
  HERO_LOCKED_MSG,
  invalidateHeroValidation,
} from "@/lib/heroes/editable";
import { heroFieldVisibility } from "@/lib/heroes/fields";
import { notifyUser } from "@/lib/notifications";
import {
  assertCanPlayInGroup,
  assertNotDirectorOfInvite,
  DIRECTOR_PLAYER_MSG,
} from "@/lib/groups/director-guard";
import type { League, LeagueEquipmentPack, LeagueEquipmentPackItem } from "@/lib/types";
import { allocateUniqueSlug, heroPublicPath, regeneratePublicSlug } from "@/lib/slugs";
import { uploadUserMedia } from "@/lib/media/upload";

const HOME = "/jugador";

function fold(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

function listAllows(allowed: string[] | null | undefined, id: string | null, name: string | null): boolean {
  if (!allowed?.length) return true;
  if (!id && !name) return false;
  const cand = [id, name].filter(Boolean).map((x) => fold(String(x)));
  return allowed.some((a) => {
    const fa = fold(a);
    return cand.some((c) => c === fa || c.includes(fa) || fa.includes(c));
  });
}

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

/** Tras tocar equipo o conjuros, volver a la pestaña Equipo y no al principio de la ficha. */
const atGear = (url: string) => `${url}#equipo`;

export async function createHeroFull(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const fields = heroFields(fd);
  const backNuevo = `${HOME}/heroes/nuevo`;
  if (!fields.name) redirect(withMsg(backNuevo, "err", "Todo héroe necesita un nombre."));

  let sheet: Record<string, unknown> = {};
  try {
    sheet = JSON.parse(str(fd, "sheet") || "{}") as Record<string, unknown>;
  } catch {
    sheet = {};
  }

  const leagueId = str(fd, "league_id");
  const packId = str(fd, "equipment_pack_id");
  const classIdHint = str(fd, "class_id");
  let level = Math.max(1, Math.round(num(fd, "level", 1)));
  let xp = Math.max(0, Math.round(num(fd, "xp", 0)));
  let inv = parseJsonArray<{
    catalog_id?: string | null;
    name: string;
    kind: string;
    qty?: number;
    equipped?: boolean;
    stats?: Record<string, unknown>;
  }>(str(fd, "inventory_json"));

  if (leagueId) {
    const { data: leagueRow } = await supabase.from("leagues").select("*").eq("id", leagueId).maybeSingle();
    if (!leagueRow) redirect(withMsg(backNuevo, "err", "La liga de forja no existe."));
    const league = leagueRow as League;

    if (resolveGameSystem(fields.game_system) !== resolveGameSystem(league.game_system)) {
      redirect(withMsg(backNuevo, "err", "El sistema de juego debe coincidir con el de la liga."));
    }

    const method = String(sheet.roll_method ?? "");
    const methods = league.attr_methods?.length ? league.attr_methods : ["3d6", "4d6"];
    if (method && !methods.includes(method)) {
      redirect(withMsg(backNuevo, "err", "Método de atributos no permitido en esta liga."));
    }

    const classes = getClasses(league.game_system);
    const cls =
      classes.find((c) => c.id === classIdHint) ||
      classes.find((c) => fold(c.name) === fold(fields.class ?? ""));
    if (!cls) redirect(withMsg(backNuevo, "err", "Clase no reconocida."));
    if (!listAllows(league.allowed_class_ids, cls.id, cls.name)) {
      redirect(withMsg(backNuevo, "err", "La clase del héroe no está permitida en esta liga."));
    }

    if (resolveGameSystem(league.game_system) === "cronicas") {
      const sp = getSpecies(league.game_system).find(
        (s) => fold(s.name) === fold(fields.ancestry ?? "") || fold(s.id) === fold(fields.ancestry ?? ""),
      );
      if (!listAllows(league.allowed_species_ids, sp?.id ?? null, fields.ancestry)) {
        redirect(withMsg(backNuevo, "err", "La especie del héroe no está permitida en esta liga."));
      }
    }

    if (league.allowed_alignments?.length) {
      if (!fields.alignment || !league.allowed_alignments.some((a) => fold(a) === fold(fields.alignment!))) {
        redirect(withMsg(backNuevo, "err", "El alineamiento no está permitido en esta liga."));
      }
    }

    const startLv = Math.max(1, league.starting_level ?? 1);
    const build = buildStartingHeroStats(resolveGameSystem(league.game_system), cls, fields.attr_con, startLv);
    level = build.level;
    xp = build.xp;
    fields.hp = build.hp;
    fields.hp_max = build.hp_max;
    sheet.class_features = build.features;
    sheet.starting_hp_rolls = build.hpRolls;
    sheet.forge_level = build.level;
    sheet.origin_league_id = league.id;

    if (league.equipment_mode === "packs") {
      if (!packId) redirect(withMsg(backNuevo, "err", "Debes elegir un pack de equipo de la liga."));
      const { data: packRow } = await supabase
        .from("league_equipment_packs")
        .select("*")
        .eq("id", packId)
        .eq("league_id", league.id)
        .eq("active", true)
        .maybeSingle();
      if (!packRow) redirect(withMsg(backNuevo, "err", "Pack de equipo no válido."));
      const pack = packRow as LeagueEquipmentPack;
      if (pack.class_ids?.length && !listAllows(pack.class_ids, cls.id, cls.name)) {
        redirect(withMsg(backNuevo, "err", "Ese pack no está disponible para tu clase."));
      }
      fields.gold = Math.max(0, pack.gold);
      inv = (pack.items as LeagueEquipmentPackItem[]).map((row) => ({
        catalog_id: row.catalog_id ?? null,
        name: row.name,
        kind: row.kind || "gear",
        qty: row.qty ?? 1,
        equipped: row.equipped ?? (row.kind === "armor" || row.kind === "shield" || row.kind === "weapon"),
        stats: {},
      }));
      sheet.equipment_pack_id = pack.id;
    }

    if (fields.group_id) {
      const gate = checkHeroLeagueEligibility(
        {
          class: fields.class,
          ancestry: fields.ancestry,
          alignment: fields.alignment,
          level,
          game_system: fields.game_system,
          sheet,
          status: "activo",
        },
        league,
      );
      if (!gate.ok) redirect(withMsg(backNuevo, "err", gate.reason));
    }
  }

  if (fields.group_id) {
    try {
      await assertCanPlayInGroup(supabase, user.id, fields.group_id);
    } catch (e) {
      redirect(withMsg(backNuevo, "err", humanError(e instanceof Error ? e.message : DIRECTOR_PLAYER_MSG)));
    }
  }

  if (fields.group_id && !leagueId) {
    const gate = await assertHeroEligibleForGroup(
      supabase,
      {
        class: fields.class,
        ancestry: fields.ancestry,
        alignment: fields.alignment,
        level,
        game_system: fields.game_system,
        sheet,
        status: "activo",
      },
      fields.group_id,
    );
    if (!gate.ok) redirect(withMsg(backNuevo, "err", gate.reason));
  }

  const portraitFile = fd.get("portrait_image");
  if (portraitFile instanceof File && portraitFile.size > 0) {
    try {
      const { publicUrl } = await uploadUserMedia(user.id, "portrait", portraitFile, str(fd, "portrait_pixelated") === "1");
      fields.portrait_url = publicUrl;
    } catch (e) {
      redirect(withMsg(backNuevo, "err", humanError(e instanceof Error ? e.message : "No se pudo subir el retrato.")));
    }
  }

  const slug = await allocateUniqueSlug(supabase, "heroes", fields.name, { fallback: "heroe" });
  const { data, error } = await supabase
    .from("heroes")
    .insert({ ...fields, owner_id: user.id, sheet, xp, level, slug })
    .select("id, slug")
    .single();
  if (error) redirect(withMsg(backNuevo, "err", humanError(error.message)));

  if (inv.length) {
    const { error: invErr } = await supabase.from("hero_inventory").insert(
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
    if (invErr) {
      await supabase.from("heroes").delete().eq("id", data.id);
      redirect(withMsg(backNuevo, "err", humanError(invErr.message)));
    }
  }

  const spells = parseJsonArray<{ catalog_id: string; prepared?: boolean }>(str(fd, "spells_json"));
  if (spells.length) {
    const { error: spellErr } = await supabase.from("hero_spells").insert(
      spells.map((s) => ({
        hero_id: data.id,
        catalog_id: s.catalog_id,
        prepared: !!s.prepared,
      })),
    );
    if (spellErr) {
      await supabase.from("heroes").delete().eq("id", data.id);
      redirect(withMsg(backNuevo, "err", humanError(spellErr.message)));
    }
  }

  const { recordActivity } = await import("@/lib/social");
  await recordActivity(supabase, {
    kind: "hero_created",
    entity_type: "hero",
    entity_id: data.id,
    actor_id: user.id,
    title: `${fields.name} forjado`,
    summary: [fields.ancestry, fields.class].filter(Boolean).join(" · ") || null,
    url_path: heroPublicPath(data.slug),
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
  const { supabase, user } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${id}`;
  const fields = heroFields(fd);
  if (!fields.name) redirect(withMsg(back, "err", "El nombre no puede quedar en blanco."));

  try {
    await assertHeroEditableByOwner(supabase, id, user.id);
  } catch (e) {
    redirect(withMsg(back, "err", humanError(e instanceof Error ? e.message : HERO_LOCKED_MSG)));
  }

  const { data: current } = await supabase
    .from("heroes")
    .select("id, name, slug, level, sheet, status, group_id, class, ancestry, alignment, game_system")
    .eq("id", id)
    .maybeSingle();
  if (!current) redirect(withMsg(back, "err", "Héroe no encontrado."));

  // Al cambiar de compañía (o asignar una), aplicar reglas de las ligas de destino.
  if (fields.group_id && fields.group_id !== current.group_id) {
    try {
      await assertCanPlayInGroup(supabase, user.id, fields.group_id);
    } catch (e) {
      redirect(withMsg(back, "err", humanError(e instanceof Error ? e.message : DIRECTOR_PLAYER_MSG)));
    }
    const gate = await assertHeroEligibleForGroup(
      supabase,
      {
        id,
        class: fields.class ?? current.class,
        ancestry: fields.ancestry ?? current.ancestry,
        alignment: fields.alignment ?? current.alignment,
        level: current.level,
        game_system: fields.game_system ?? current.game_system,
        sheet: current.sheet,
        status: current.status,
      },
      fields.group_id,
    );
    if (!gate.ok) redirect(withMsg(back, "err", gate.reason));
  }

  const vis = heroFieldVisibility(fields.game_system);
  const patch: Record<string, unknown> = {
    ...fields,
    validated: false,
  };
  // Aventuras: no pisar ancestry/deidad ocultas si el form no las gestiona.
  if (!vis.showAncestry) patch.ancestry = current.ancestry;
  if (!vis.showDeity) delete patch.deity;

  // Renombre → slug público nuevo (y actualiza activity_events).
  if (fields.name !== current.name) {
    patch.slug = await regeneratePublicSlug(supabase, "heroes", id, fields.name, {
      fallback: "heroe",
      previousSlug: current.slug,
    });
  }

  const { error } = await supabase.from("heroes").update(patch).eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  if (typeof patch.slug === "string" && current.slug) {
    revalidatePath(heroPublicPath(current.slug));
    revalidatePath(heroPublicPath(patch.slug));
  }
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Hoja guardada. Envíala a validar cuando esté lista."));
}

export async function addInventoryItem(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const heroId = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${heroId}`;
  try {
    await assertHeroEditableByOwner(supabase, heroId, user.id);
  } catch (e) {
    redirect(atGear(withMsg(back, "err", humanError(e instanceof Error ? e.message : HERO_LOCKED_MSG))));
  }
  const catalogId = str(fd, "catalog_id");
  // Los aventureros solo añaden del catálogo; lo personalizado lo crea la organización.
  if (!catalogId) {
    redirect(atGear(withMsg(back, "err", "Elige un objeto del catálogo oficial.")));
  }
  const { data: hero } = await supabase
    .from("heroes")
    .select("game_system, class, ancestry, gold, sheet, attr_str, attr_dex, attr_con, attr_int, attr_wis, attr_cha")
    .eq("id", heroId)
    .maybeSingle();
  const { findItem, canUseItem, findHeroClass } = await import("@/lib/rules");
  const { hydrateRules } = await import("@/lib/rules/db");
  await hydrateRules();
  const item = findItem(hero?.game_system, catalogId);
  if (!item) redirect(atGear(withMsg(back, "err", "Ese objeto no está en el catálogo.")));
  if (item.kind === "custom") {
    redirect(atGear(withMsg(back, "err", "Los objetos personalizados solo los añade la organización.")));
  }
  if (hero) {
    const cls = findHeroClass(hero.game_system, hero.class);
    const use = canUseItem(item, cls, {
      str: hero.attr_str,
      dex: hero.attr_dex,
      con: hero.attr_con,
      int: hero.attr_int,
      wis: hero.attr_wis,
      cha: hero.attr_cha,
    });
    if (!use.ok) redirect(atGear(withMsg(back, "err", use.reason)));
    const qty = Math.max(1, Math.round(num(fd, "qty", 1)));
    const { data: carried } = await supabase.from("hero_inventory").select("*").eq("hero_id", heroId);
    const { allItems } = await import("@/lib/rules");
    const { matchKey } = await import("@/lib/rules/foundry/names");
    const { heroLoad, loadBlocksCarry } = await import("@/lib/heroes/load");
    const catalogOf = (row: { catalog_id: string | null; name: string }) =>
      (row.catalog_id ? findItem(hero.game_system, row.catalog_id) : undefined) ??
      allItems(hero.game_system).find((c) => matchKey(c.name) === matchKey(row.name));
    const nextInv = [
      ...((carried ?? []) as import("@/lib/types").HeroInventoryItem[]),
      { id: "new", hero_id: heroId, catalog_id: catalogId, name: item.name, kind: item.kind, qty, equipped: false, notes: null, stats: {} },
    ];
    const blocked = loadBlocksCarry(heroLoad(hero, nextInv, catalogOf));
    if (blocked) redirect(atGear(withMsg(back, "err", blocked)));
  }
  const wantedSlot = str(fd, "equip_slot");
  const { data: inserted, error } = await supabase.from("hero_inventory").insert({
    hero_id: heroId,
    catalog_id: catalogId,
    name: item.name,
    kind: item.kind,
    qty: Math.max(1, Math.round(num(fd, "qty", 1))),
    // Con hueco elegido se equipa abajo con las mismas reglas que al arrastrar desde la mochila.
    equipped: wantedSlot ? false : !!fd.get("equipped"),
    notes: str(fd, "notes"),
    stats: {
      damage: item.damage ?? null,
      damageTwoHands: item.damageTwoHands ?? null,
      rangeM: item.rangeM ?? null,
      acBonus: item.acBonus ?? null,
      acAme: item.acAme ?? null,
      costGold: item.costGold ?? null,
    },
  }).select("id").single();
  if (error) redirect(atGear(withMsg(back, "err", humanError(error.message))));
  let okMsg = "Objeto añadido al inventario.";
  if (wantedSlot && inserted) {
    const { planEquipChange } = await import("@/lib/heroes/equip-slots");
    const { allItems } = await import("@/lib/rules");
    const { matchKey } = await import("@/lib/rules/foundry/names");
    const { data: rows } = await supabase.from("hero_inventory").select("*").eq("hero_id", heroId);
    const catalogOf = (row: { catalog_id: string | null; name: string }) =>
      (row.catalog_id ? findItem(hero?.game_system, row.catalog_id) : undefined) ??
      allItems(hero?.game_system).find((c) => matchKey(c.name) === matchKey(row.name));
    const plan = planEquipChange(
      (rows ?? []) as import("@/lib/types").HeroInventoryItem[],
      catalogOf,
      inserted.id as string,
      true,
      wantedSlot,
    );
    if (plan.ok) {
      for (const patch of plan.patches) {
        await supabase
          .from("hero_inventory")
          .update({ equipped: patch.equipped, equip_slot: patch.equip_slot })
          .eq("id", patch.id)
          .eq("hero_id", heroId);
      }
      okMsg = `${item.name} equipado.`;
    } else {
      // El objeto ya está en la mochila: no se pierde, solo no se pudo vestir.
      okMsg = `${item.name} va a la mochila: ${plan.reason}`;
    }
  }
  await invalidateHeroValidation(supabase, heroId);
  revalidatePath(back);
  redirect(atGear(withMsg(back, "ok", okMsg)));
}

export async function toggleInventoryEquipped(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const heroId = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${heroId}`;
  try {
    await assertHeroEditableByOwner(supabase, heroId, user.id);
  } catch (e) {
    redirect(atGear(withMsg(back, "err", humanError(e instanceof Error ? e.message : HERO_LOCKED_MSG))));
  }
  const itemId = str(fd, "item_id")!;
  const equipped = str(fd, "equipped") === "1";
  const wanted = str(fd, "equip_slot");
  const { data: hero } = await supabase
    .from("heroes")
    .select("game_system, class, ancestry, gold, sheet, attr_str, attr_dex, attr_con, attr_int, attr_wis, attr_cha")
    .eq("id", heroId)
    .maybeSingle();
  const { data: inventory } = await supabase.from("hero_inventory").select("*").eq("hero_id", heroId);
  const rows = (inventory ?? []) as import("@/lib/types").HeroInventoryItem[];
  const current = rows.find((row) => row.id === itemId);
  if (!current) redirect(atGear(withMsg(back, "err", "Ese objeto no está en el inventario.")));
  const { findItem, canUseItem, findHeroClass, allItems } = await import("@/lib/rules");
  const { hydrateRules } = await import("@/lib/rules/db");
  const { matchKey } = await import("@/lib/rules/foundry/names");
  const { planEquipChange } = await import("@/lib/heroes/equip-slots");
  const { heroLoad, loadBlocksCarry } = await import("@/lib/heroes/load");
  await hydrateRules();
  const catalogOf = (row: { catalog_id: string | null; name: string }) =>
    (row.catalog_id ? findItem(hero?.game_system, row.catalog_id) : undefined) ??
    allItems(hero?.game_system).find((c) => matchKey(c.name) === matchKey(row.name));
  if (equipped && hero) {
    const catalog = catalogOf(current);
    if (catalog) {
      const cls = findHeroClass(hero.game_system, hero.class);
      const use = canUseItem(catalog, cls, {
        str: hero.attr_str,
        dex: hero.attr_dex,
        con: hero.attr_con,
        int: hero.attr_int,
        wis: hero.attr_wis,
        cha: hero.attr_cha,
      });
      if (!use.ok) redirect(atGear(withMsg(back, "err", use.reason)));
    }
    // El objeto ya está en el inventario: equipar no suma VE, pero no se viste sobrecargado.
    const blocked = loadBlocksCarry(heroLoad(hero, rows, catalogOf));
    if (blocked) redirect(atGear(withMsg(back, "err", blocked)));
  }
  const plan = planEquipChange(rows, catalogOf, itemId, equipped, wanted);
  if (!plan.ok) redirect(atGear(withMsg(back, "err", plan.reason)));
  for (const patch of plan.patches) {
    const { error: eqErr } = await supabase
      .from("hero_inventory")
      .update({ equipped: patch.equipped, equip_slot: patch.equip_slot })
      .eq("id", patch.id)
      .eq("hero_id", heroId);
    if (eqErr) redirect(atGear(withMsg(back, "err", humanError(eqErr.message))));
  }
  await invalidateHeroValidation(supabase, heroId);
  revalidatePath(back);
  redirect(atGear(withMsg(back, "ok", equipped ? "Equipado." : "Guardado en la mochila.")));
}

export async function removeInventoryItem(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const heroId = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${heroId}`;
  try {
    await assertHeroEditableByOwner(supabase, heroId, user.id);
  } catch (e) {
    redirect(atGear(withMsg(back, "err", humanError(e instanceof Error ? e.message : HERO_LOCKED_MSG))));
  }
  await supabase.from("hero_inventory").delete().eq("id", str(fd, "item_id")!).eq("hero_id", heroId);
  await invalidateHeroValidation(supabase, heroId);
  revalidatePath(back);
  redirect(atGear(withMsg(back, "ok", "Objeto retirado.")));
}

export async function toggleHeroSpell(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const heroId = str(fd, "hero_id")!;
  const catalogId = str(fd, "catalog_id")!;
  const back = `${HOME}/heroes/${heroId}`;
  try {
    await assertHeroEditableByOwner(supabase, heroId, user.id);
  } catch (e) {
    redirect(atGear(withMsg(back, "err", humanError(e instanceof Error ? e.message : HERO_LOCKED_MSG))));
  }
  const known = str(fd, "known") === "1";
  if (known) {
    const { error } = await supabase.from("hero_spells").upsert(
      { hero_id: heroId, catalog_id: catalogId, prepared: str(fd, "prepared") === "1" },
      { onConflict: "hero_id,catalog_id" },
    );
    if (error) redirect(atGear(withMsg(back, "err", humanError(error.message))));
  } else {
    await supabase.from("hero_spells").delete().eq("hero_id", heroId).eq("catalog_id", catalogId);
  }
  await invalidateHeroValidation(supabase, heroId);
  revalidatePath(back);
  redirect(atGear(withMsg(back, "ok", "Libro de conjuros actualizado.")));
}

export async function setEpitaph(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${id}`;
  const { error } = await supabase
    .from("heroes")
    .update({ epitaph: str(fd, "epitaph"), backstory: str(fd, "backstory") })
    .eq("id", id)
    .eq("owner_id", user.id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath("/cementerio");
  redirect(withMsg(back, "ok", "Las palabras han sido grabadas en la piedra."));
}

export async function retireHero(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error } = await supabase.from("heroes").update({ status: "retirado" }).eq("id", id).eq("owner_id", user.id).eq("status", "activo");
  if (error) redirect(withMsg(`${HOME}/heroes/${id}`, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "Tu héroe cuelga la espada. Que disfrute de su retiro en la taberna."));
}

export async function unretireHero(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error } = await supabase.from("heroes").update({ status: "activo", retired_at: null }).eq("id", id).eq("owner_id", user.id).eq("status", "retirado");
  if (error) redirect(withMsg(`${HOME}/heroes/${id}`, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(`${HOME}/heroes/${id}`, "ok", "¡El viejo aventurero vuelve a los caminos!"));
}

export async function deleteHero(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error, count } = await supabase.from("heroes").delete({ count: "exact" }).eq("id", id).eq("owner_id", user.id);
  if (error || !count) redirect(withMsg(`${HOME}/heroes/${id}`, "err", error ? humanError(error.message) : "Solo puedes borrar héroes que aún no han sido validados."));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "El héroe ha sido borrado de los registros."));
}

/** Avisa al DJ de la compañía para que valide la hoja pendiente. */
export async function requestHeroValidation(fd: FormData) {
  const { supabase, user, profile } = await requireRole("any", HOME);
  const heroId = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${heroId}`;
  const { data: hero } = await supabase
    .from("heroes")
    .select("id, name, validated, group_id, status, owner_id")
    .eq("id", heroId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!hero) redirect(withMsg(back, "err", "Héroe no encontrado."));
  if (hero.status === "caido") {
    redirect(withMsg(back, "err", HERO_FALLEN_MSG));
  }
  if (hero.validated) {
    redirect(withMsg(back, "err", "Esta hoja ya está validada."));
  }
  if (!hero.group_id) {
    redirect(withMsg(back, "err", "Asigna el héroe a una compañía para enviarlo a validar."));
  }
  const { data: group } = await supabase.from("groups").select("id, director_id, name").eq("id", hero.group_id).maybeSingle();
  if (!group?.director_id) redirect(withMsg(back, "err", "La compañía no tiene Director."));
  await notifyUser(supabase, {
    userId: group.director_id,
    kind: "hero_validation_request",
    title: `Validación pendiente · ${hero.name}`,
    body: `${profile.display_name} pide validar la hoja de «${hero.name}» en ${group.name ?? "la compañía"}.`,
    href: `/director/grupos/${group.id}#heroes`,
    refType: "hero",
    refId: heroId,
  });
  revalidatePath(back);
  redirect(withMsg(back, "ok", "Solicitud de validación enviada a tu Director."));
}

/** @deprecated Usar requestHeroValidation. */
export async function requestHeroUnlock(fd: FormData) {
  return requestHeroValidation(fd);
}

export async function joinGroup(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const code = str(fd, "code");
  if (!code) redirect(withMsg(HOME, "err", "Introduce el código que te ha dado tu director."));
  try {
    await assertNotDirectorOfInvite(supabase, user.id, code);
  } catch (e) {
    redirect(withMsg(HOME, "err", humanError(e instanceof Error ? e.message : DIRECTOR_PLAYER_MSG)));
  }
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
  const back = formBack(fd, HOME);
  const display_name = str(fd, "display_name");
  if (!display_name) redirect(withMsg(back, "err", "Tu nombre no puede quedar en blanco."));
  const { error } = await supabase
    .from("profiles")
    .update({ display_name, bio: str(fd, "bio") })
    .eq("id", user.id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  revalidatePath("/", "layout");
  revalidatePath("/cuenta");
  redirect(withMsg(back, "ok", "Perfil actualizado."));
}

/** Solicita el rango de Director de Juego (solo aventureros sin solicitud pendiente). */
export async function requestDirector(fd: FormData) {
  const { supabase, user, profile } = await requireRole("any", HOME);
  const back = formBack(fd, HOME);
  if (profile.role !== "jugador") {
    redirect(withMsg(back, "err", "Solo un aventurero puede solicitar el rango de Director."));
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
      redirect(withMsg(back, "err", "Ya tienes una solicitud pendiente ante la organización."));
    }
    if (/relation|does not exist|schema cache/i.test(error.message)) {
      redirect(withMsg(back, "err", "La organización aún no tiene el libro de solicitudes. Falta aplicar la migración director_requests en Supabase."));
    }
    redirect(withMsg(back, "err", humanError(error.message)));
  }
  {
    const { adminUserIds, notifyUsers } = await import("@/lib/notifications");
    await notifyUsers(supabase, await adminUserIds(supabase), {
      kind: "director_request",
      title: `Solicitud de Director · ${profile.display_name}`,
      body: note?.slice(0, 200) || "Un aventurero pide el rango de Director.",
      href: "/admin/usuarios",
      refType: "profile",
      refId: user.id,
    });
  }
  revalidatePath(HOME);
  revalidatePath("/cuenta");
  revalidatePath("/admin");
  revalidatePath("/admin/usuarios");
  redirect(withMsg(back, "ok", "Solicitud enviada. La organización la revisará y te llegará un aviso con la respuesta."));
}
