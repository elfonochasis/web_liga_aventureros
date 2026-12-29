"use server";

import { revalidatePath } from "@/lib/revalidate";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { formBack, humanError, num, str, withMsg } from "@/lib/format";
import { syncRulesToDb } from "@/lib/rules/sync";
import { invalidateRulesCache } from "@/lib/rules/db";
import { resolveCatalogIcon } from "@/lib/rules/icons";
import type { GameSystemId } from "@/lib/rules";
import { parseFeatureLine } from "@/lib/rules/feature-text";

const ADMIN = "/admin/reglas";

async function admin() {
  return requireRole(["admin"], "/admin");
}

function lines(raw: string | null): string[] {
  return (raw || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
}

function scrub(data: Record<string, unknown>) {
  for (const key of Object.keys(data)) {
    if (data[key] === undefined) delete data[key];
  }
  return data;
}

async function preserveActive(
  supabase: Awaited<ReturnType<typeof admin>>["supabase"],
  table: "rule_classes" | "rule_species" | "rule_items",
  id: string,
  fd: FormData,
): Promise<boolean> {
  const activeRaw = fd.get("active");
  if (activeRaw === "true" || activeRaw === "false") return activeRaw === "true";
  const { data } = await supabase.from(table).select("active").eq("id", id).maybeSingle();
  return data?.active ?? true;
}

/** Importa catálogos seed → tablas rule_*. */
export async function importRulesFromJson(fd: FormData) {
  const { supabase } = await admin();
  const system = str(fd, "game_system") as GameSystemId | null;
  // redirect() lanza una excepción: va fuera del try para que el catch no convierta el éxito en error.
  let n: number;
  try {
    n = await syncRulesToDb(supabase, system === "aventuras" || system === "cronicas" ? system : undefined);
  } catch (e) {
    redirect(withMsg(ADMIN, "err", humanError(e instanceof Error ? e.message : "Error al importar")));
  }
  revalidatePath(ADMIN);
  redirect(withMsg(ADMIN, "ok", `Importados/actualizados ${n} registros de reglas.`));
}

function csvIds(raw: string | null): string[] {
  return (raw || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
}

function optRound(fd: FormData, key: string): number | undefined {
  return str(fd, key) ? Math.round(num(fd, key)) : undefined;
}

function optFloat(fd: FormData, key: string): number | undefined {
  return str(fd, key) ? num(fd, key) : undefined;
}

/** Guarda un objeto del catálogo desde el formulario visual (sin JSON manual). */
export async function upsertRuleItem(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "id");
  const game_system = str(fd, "game_system");
  const kind = str(fd, "kind");
  const name = str(fd, "name");
  const back = formBack(fd, ADMIN);
  if (!id || !game_system || !kind || !name) redirect(withMsg(back, "err", "Faltan campos obligatorios."));

  const tags = csvIds(str(fd, "tags"));
  const allowedClassIds = csvIds(str(fd, "allowed_classes"));
  const forbiddenClassIds = csvIds(str(fd, "forbidden_classes"));
  const minAttrs: Record<string, number> = {};
  for (const [key, field] of [
    ["str", "req_str"],
    ["dex", "req_dex"],
    ["con", "req_con"],
    ["int", "req_int"],
    ["wis", "req_wis"],
    ["cha", "req_cha"],
  ] as const) {
    const n = optRound(fd, field);
    if (n != null) minAttrs[key] = n;
  }

  const costGold = optRound(fd, "cost");
  const costLabel = str(fd, "cost_label") || (costGold != null ? `${costGold} mo` : undefined);

  // Siempre persistimos un icono en BD (picker o heurística por nombre/tipo).
  const gameIcon = resolveCatalogIcon({
    gameIcon: str(fd, "game_icon"),
    kind,
    name,
    tags,
  });

  const data: Record<string, unknown> = {
    id,
    name,
    kind,
    costGold,
    cost: costLabel,
    category: str(fd, "category") || undefined,
    damage: str(fd, "damage") || undefined,
    damageTwoHands: str(fd, "damage_two_hands") || undefined,
    acBonus: optRound(fd, "ac_bonus"),
    acAme: optRound(fd, "ac_ame"),
    acAmeAlt: optRound(fd, "ac_ame_alt"),
    acBonusHead: optRound(fd, "ac_bonus_head"),
    encumbrance: optFloat(fd, "ve"),
    weightKg: optFloat(fd, "weight_kg"),
    rangeM: optFloat(fd, "range_m"),
    capacity: optRound(fd, "capacity"),
    attackers: optRound(fd, "attackers"),
    valueGold: optRound(fd, "value_gold"),
    spellLevel: optRound(fd, "spell_level"),
    tags,
    notes: str(fd, "description") || undefined,
    gameIcon,
  };

  if (Object.keys(minAttrs).length || allowedClassIds.length || forbiddenClassIds.length) {
    data.requirements = {
      ...(Object.keys(minAttrs).length ? { minAttrs } : {}),
      ...(allowedClassIds.length ? { allowedClassIds } : {}),
      ...(forbiddenClassIds.length ? { forbiddenClassIds } : {}),
    };
  }

  // Quitar undefined para un JSON limpio en `data`.
  for (const key of Object.keys(data)) {
    if (data[key] === undefined) delete data[key];
  }

  const activeRaw = fd.get("active");
  const hasActive = activeRaw === "true" || activeRaw === "false";
  const { data: existing } = await supabase.from("rule_items").select("active").eq("id", id).maybeSingle();

  const { error } = await supabase.from("rule_items").upsert({
    id,
    game_system,
    kind,
    name,
    cost: costGold ?? null,
    damage: str(fd, "damage"),
    ac_bonus: optRound(fd, "ac_bonus") ?? null,
    ac_ame: optRound(fd, "ac_ame") ?? null,
    ve: optFloat(fd, "ve") ?? null,
    tags,
    description: str(fd, "description"),
    image_url: str(fd, "image_url") || null,
    game_icon: gameIcon,
    data,
    active: hasActive ? activeRaw === "true" : (existing?.active ?? true),
    updated_at: new Date().toISOString(),
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  invalidateRulesCache(game_system as GameSystemId);
  revalidatePath(ADMIN);
  redirect(withMsg(`/admin/reglas/item/${id}`, "ok", "Objeto guardado."));
}

export async function upsertRuleSpell(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "id");
  const game_system = str(fd, "game_system");
  const name = str(fd, "name");
  const back = formBack(fd, ADMIN);
  if (!id || !game_system || !name) redirect(withMsg(back, "err", "Faltan campos obligatorios."));
  const lists = (str(fd, "lists") || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

  const gameIcon = resolveCatalogIcon({ gameIcon: str(fd, "game_icon"), spell: true });
  const data = {
    id,
    name,
    level: Math.round(num(fd, "level", 1)),
    lists,
    range: str(fd, "range") || undefined,
    duration: str(fd, "duration") || undefined,
    description: str(fd, "description") || "",
    gameIcon,
  };

  const { data: existingSpell } = await supabase.from("rule_spells").select("active").eq("id", id).maybeSingle();
  const activeRaw = fd.get("active");
  const hasActive = activeRaw === "true" || activeRaw === "false";

  const { error } = await supabase.from("rule_spells").upsert({
    id,
    game_system,
    name,
    level: data.level,
    lists,
    range: str(fd, "range"),
    duration: str(fd, "duration"),
    description: str(fd, "description"),
    image_url: str(fd, "image_url") || null,
    game_icon: gameIcon,
    data,
    active: hasActive ? activeRaw === "true" : (existingSpell?.active ?? true),
    updated_at: new Date().toISOString(),
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  invalidateRulesCache(game_system as GameSystemId);
  revalidatePath(ADMIN);
  redirect(withMsg(`/admin/reglas/spell/${id}`, "ok", "Conjuro guardado."));
}

/** Guarda clase desde formulario visual (sin JSON). */
export async function upsertRuleClass(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "id");
  const game_system = str(fd, "game_system");
  const name = str(fd, "name");
  const back = formBack(fd, ADMIN);
  if (!id || !game_system || !name) redirect(withMsg(back, "err", "Faltan campos."));

  const features = lines(str(fd, "features_text"));
  const xpTable = lines(str(fd, "xp_table"))
    .map((x) => Number(x))
    .filter((n) => Number.isFinite(n));
  /** Formato: «3: Rasgo A; Rasgo B» → progression rows. */
  const progression = lines(str(fd, "progression_text"))
    .map((line) => {
      const m = line.match(/^(\d+)\s*[:\-–]\s*(.+)$/);
      if (!m) return null;
      const level = Number(m[1]);
      const feats = m[2]
        .split(";")
        .map((x) => x.trim())
        .filter(Boolean);
      if (!Number.isFinite(level) || level < 1 || !feats.length) return null;
      return { level, xp: xpTable[level - 1] ?? 0, features: feats };
    })
    .filter((x): x is { level: number; xp: number; features: string[] } => !!x);

  const minAttrs: Record<string, number> = {};
  for (const key of ["str", "dex", "con", "int", "wis", "cha"] as const) {
    const n = optRound(fd, `min_${key}`);
    if (n != null) minAttrs[key] = n;
  }

  const primaries = csvIds(str(fd, "primaries"));
  const alignments = csvIds(str(fd, "alignments"));
  const spellLists = csvIds(str(fd, "spell_lists"));
  const weaponTags = csvIds(str(fd, "weapon_tags"));
  const armorTags = csvIds(str(fd, "armor_tags"));
  const weapons = lines(str(fd, "weapons"));
  const armor = lines(str(fd, "armor"));
  const startingGoldDice = str(fd, "starting_gold") || undefined;

  const data = scrub({
    id,
    name,
    hitDie: Math.round(num(fd, "hit_die", 8)),
    maxLevel: optRound(fd, "max_level"),
    weaponMode: str(fd, "weapon_mode") || "all",
    armorMode: str(fd, "armor_mode") || "all",
    weapons: weapons.length ? weapons : undefined,
    armor: armor.length ? armor : undefined,
    weaponTags: weaponTags.length ? weaponTags : undefined,
    armorTags: armorTags.length ? armorTags : undefined,
    spellLists: spellLists.length ? spellLists : undefined,
    spellcastingStartLevel: optRound(fd, "spellcasting_start"),
    startingGoldDice,
    notes: str(fd, "notes") || undefined,
    features,
    featureIds: features.map((_, i) => `${id}-feat-${i + 1}`),
    raceAsClass: fd.get("race_as_class") === "1",
    xpTable: xpTable.length ? xpTable : undefined,
    progression: progression.length ? progression : undefined,
    primaries: primaries.length ? primaries : undefined,
    minAttrs: Object.keys(minAttrs).length ? minAttrs : undefined,
    alignments: alignments.length ? alignments : undefined,
  });

  // PK global: prefijo de sistema para no colisionar AME/Crónicas.
  const rowId = id.startsWith(`${game_system}-`) ? id : `${game_system}-${id}`;
  const active = await preserveActive(supabase, "rule_classes", rowId, fd);
  const { error } = await supabase.from("rule_classes").upsert({
    id: rowId,
    game_system,
    name,
    data,
    image_url: str(fd, "image_url") || null,
    active,
    updated_at: new Date().toISOString(),
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  for (let i = 0; i < features.length; i++) {
    const fid = `${id}-feat-${i + 1}`;
    const featureRowId = `${game_system}-${fid}`;
    const parsed = parseFeatureLine(features[i]);
    await supabase.from("rule_features").upsert({
      id: featureRowId,
      game_system,
      name: parsed.name,
      description: parsed.description,
      source: "class",
      data: { id: fid, name: parsed.name, description: parsed.description, source: "class" },
      active: true,
      updated_at: new Date().toISOString(),
    });
  }

  invalidateRulesCache(game_system as GameSystemId);
  revalidatePath(ADMIN);
  redirect(withMsg(`/admin/reglas/class/${rowId}`, "ok", "Clase guardada."));
}

/** Guarda especie desde formulario visual (sin JSON). */
export async function upsertRuleSpecies(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "id");
  const game_system = str(fd, "game_system");
  const name = str(fd, "name");
  const back = formBack(fd, ADMIN);
  if (!id || !game_system || !name) redirect(withMsg(back, "err", "Faltan campos."));

  const traits = lines(str(fd, "traits_text"));
  const skillNotes = lines(str(fd, "skill_notes"));
  const modifiers: Record<string, number> = {};
  for (const key of ["str", "dex", "con", "int", "wis", "cha"] as const) {
    if (str(fd, `mod_${key}`)) modifiers[key] = Math.round(num(fd, `mod_${key}`));
  }

  const favoredAll = fd.get("favored_all") === "1";
  const favoredIds = csvIds(str(fd, "favored_classes"));
  const sizeRaw = str(fd, "size");
  const size = sizeRaw === "pequeño" || sizeRaw === "mediano" || sizeRaw === "grande" ? sizeRaw : undefined;

  const data = scrub({
    id,
    name,
    notes: str(fd, "notes") || undefined,
    size,
    movement: optRound(fd, "movement"),
    languages: csvIds(str(fd, "languages")),
    traits,
    skillNotes,
    featureIds: [...traits, ...skillNotes].map((_, i) => `${id}-trait-${i + 1}`),
    modifiers: Object.keys(modifiers).length ? modifiers : undefined,
    favoredClasses: favoredAll ? "todas" : favoredIds.length ? favoredIds : undefined,
  });

  const rowId = id.startsWith(`${game_system}-`) ? id : `${game_system}-${id}`;
  const active = await preserveActive(supabase, "rule_species", rowId, fd);
  const { error } = await supabase.from("rule_species").upsert({
    id: rowId,
    game_system,
    name,
    data,
    image_url: str(fd, "image_url") || null,
    active,
    updated_at: new Date().toISOString(),
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  const all = [...traits, ...skillNotes];
  for (let i = 0; i < all.length; i++) {
    const fid = `${id}-trait-${i + 1}`;
    const featureRowId = `${game_system}-${fid}`;
    const parsed = parseFeatureLine(all[i]);
    await supabase.from("rule_features").upsert({
      id: featureRowId,
      game_system,
      name: parsed.name,
      description: parsed.description,
      source: "species",
      data: { id: fid, name: parsed.name, description: parsed.description, source: "species" },
      active: true,
      updated_at: new Date().toISOString(),
    });
  }

  invalidateRulesCache(game_system as GameSystemId);
  revalidatePath(ADMIN);
  redirect(withMsg(`/admin/reglas/class/${rowId}?kind=species`, "ok", "Especie guardada."));
}

export async function upsertRuleFeature(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "id");
  const game_system = str(fd, "game_system");
  const name = (str(fd, "name") ?? "").slice(0, 80);
  const back = formBack(fd, ADMIN);
  if (!id || !game_system || !name) redirect(withMsg(back, "err", "Faltan campos."));
  const source = str(fd, "source") || "general";
  const description = str(fd, "description") || name;
  const levelRaw = str(fd, "level");
  const level = levelRaw ? Math.round(num(fd, "level")) : undefined;
  const data = scrub({ id, name, description, source, level: level && level > 0 ? level : undefined });
  const { error } = await supabase.from("rule_features").upsert({
    id,
    game_system,
    name,
    description,
    source,
    data,
    active: fd.get("active") !== "false",
    updated_at: new Date().toISOString(),
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  invalidateRulesCache(game_system as GameSystemId);
  revalidatePath(ADMIN);
  redirect(withMsg(`/admin/reglas/feature/${id}`, "ok", "Rasgo guardado."));
}

export async function setRuleActive(fd: FormData) {
  const { supabase } = await admin();
  const table = str(fd, "table");
  const id = str(fd, "id");
  const active = fd.get("active") !== "false";
  const back = formBack(fd, ADMIN);
  const allowed = ["rule_items", "rule_spells", "rule_classes", "rule_species", "rule_features"];
  if (!table || !allowed.includes(table) || !id) redirect(withMsg(back, "err", "Parámetros inválidos."));
  const { error } = await supabase.from(table).update({ active, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  invalidateRulesCache();
  revalidatePath(ADMIN);
  redirect(withMsg(back, "ok", active ? "Activado." : "Desactivado (soft)."));
}
