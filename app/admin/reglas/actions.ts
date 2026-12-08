"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { humanError, num, str, withMsg } from "@/lib/format";
import { syncRulesToDb } from "@/lib/rules/sync";
import { invalidateRulesCache } from "@/lib/rules/db";
import type { GameSystemId } from "@/lib/rules";

const ADMIN = "/admin/reglas";

async function admin() {
  return requireRole(["admin"], "/admin");
}

function parseDataJson(raw: string | null, back: string): Record<string, unknown> {
  try {
    return JSON.parse(raw || "{}") as Record<string, unknown>;
  } catch {
    redirect(withMsg(back, "err", "JSON inválido."));
  }
}

/** Importa catálogos seed → tablas rule_*. */
export async function importRulesFromJson(fd: FormData) {
  const { supabase } = await admin();
  const system = str(fd, "game_system") as GameSystemId | null;
  try {
    const n = await syncRulesToDb(supabase, system === "aventuras" || system === "cronicas" ? system : undefined);
    revalidatePath(ADMIN);
    redirect(withMsg(ADMIN, "ok", `Importados/actualizados ${n} registros de reglas.`));
  } catch (e) {
    redirect(withMsg(ADMIN, "err", humanError(e instanceof Error ? e.message : "Error al importar")));
  }
}

export async function upsertRuleItem(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "id");
  const game_system = str(fd, "game_system");
  const kind = str(fd, "kind");
  const name = str(fd, "name");
  const back = str(fd, "back") || ADMIN;
  if (!id || !game_system || !kind || !name) redirect(withMsg(back, "err", "Faltan campos obligatorios."));

  const reqMinStr = str(fd, "req_str");
  const data: Record<string, unknown> = {
    id,
    name,
    kind,
    costGold: str(fd, "cost") ? Math.round(num(fd, "cost")) : undefined,
    damage: str(fd, "damage") || undefined,
    tags: (str(fd, "tags") || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
    notes: str(fd, "description") || undefined,
  };
  if (reqMinStr || str(fd, "req_dex") || str(fd, "req_con")) {
    data.requirements = {
      minAttrs: {
        ...(reqMinStr ? { str: Math.round(num(fd, "req_str")) } : {}),
        ...(str(fd, "req_dex") ? { dex: Math.round(num(fd, "req_dex")) } : {}),
        ...(str(fd, "req_con") ? { con: Math.round(num(fd, "req_con")) } : {}),
        ...(str(fd, "req_int") ? { int: Math.round(num(fd, "req_int")) } : {}),
        ...(str(fd, "req_wis") ? { wis: Math.round(num(fd, "req_wis")) } : {}),
        ...(str(fd, "req_cha") ? { cha: Math.round(num(fd, "req_cha")) } : {}),
      },
      allowedClassIds: (str(fd, "allowed_classes") || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean),
    };
  }
  const extra = str(fd, "data_json");
  if (extra) {
    try {
      Object.assign(data, JSON.parse(extra) as object);
    } catch {
      /* ignore bad advanced json */
    }
  }

  const { error } = await supabase.from("rule_items").upsert({
    id,
    game_system,
    kind,
    name,
    cost: str(fd, "cost") ? Math.round(num(fd, "cost")) : null,
    damage: str(fd, "damage"),
    ac_bonus: str(fd, "ac_bonus") ? Math.round(num(fd, "ac_bonus")) : null,
    ac_ame: str(fd, "ac_ame") ? Math.round(num(fd, "ac_ame")) : null,
    ve: str(fd, "ve") ? num(fd, "ve") : null,
    tags: (data.tags as string[]) ?? [],
    description: str(fd, "description"),
    image_url: str(fd, "image_url"),
    data,
    active: fd.get("active") !== "false",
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
  const back = str(fd, "back") || ADMIN;
  if (!id || !game_system || !name) redirect(withMsg(back, "err", "Faltan campos obligatorios."));
  const lists = (str(fd, "lists") || "")
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

  const data = {
    id,
    name,
    level: Math.round(num(fd, "level", 1)),
    lists,
    range: str(fd, "range") || undefined,
    duration: str(fd, "duration") || undefined,
    description: str(fd, "description") || "",
  };

  const { error } = await supabase.from("rule_spells").upsert({
    id,
    game_system,
    name,
    level: data.level,
    lists,
    range: str(fd, "range"),
    duration: str(fd, "duration"),
    description: str(fd, "description"),
    image_url: str(fd, "image_url"),
    data,
    active: fd.get("active") !== "false",
    updated_at: new Date().toISOString(),
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  invalidateRulesCache(game_system as GameSystemId);
  revalidatePath(ADMIN);
  redirect(withMsg(`/admin/reglas/spell/${id}`, "ok", "Conjuro guardado."));
}

export async function upsertRuleClass(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "id");
  const game_system = str(fd, "game_system");
  const name = str(fd, "name");
  const back = str(fd, "back") || ADMIN;
  if (!id || !game_system || !name) redirect(withMsg(back, "err", "Faltan campos."));

  const featuresText = str(fd, "features_text") || "";
  const features = featuresText
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const xpRaw = str(fd, "xp_table") || "";
  const xpTable = xpRaw
    .split(/[,\s]+/)
    .map((x) => Number(x))
    .filter((n) => Number.isFinite(n));

  let data: Record<string, unknown> = {
    id,
    name,
    hitDie: Math.round(num(fd, "hit_die", 8)),
    maxLevel: str(fd, "max_level") ? Math.round(num(fd, "max_level")) : undefined,
    weaponMode: str(fd, "weapon_mode") || "all",
    armorMode: str(fd, "armor_mode") || "all",
    weapons: (str(fd, "weapons") || "")
      .split(";")
      .map((x) => x.trim())
      .filter(Boolean),
    armor: (str(fd, "armor") || "")
      .split(";")
      .map((x) => x.trim())
      .filter(Boolean),
    spellLists: (str(fd, "spell_lists") || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
    startingGoldDice: str(fd, "starting_gold") || undefined,
    notes: str(fd, "notes") || undefined,
    features,
    featureIds: features.map((_, i) => `${id}-feat-${i + 1}`),
    raceAsClass: fd.get("race_as_class") === "1",
    xpTable: xpTable.length ? xpTable : undefined,
  };

  const advanced = str(fd, "data_json");
  if (advanced) Object.assign(data, parseDataJson(advanced, back));

  const { error } = await supabase.from("rule_classes").upsert({
    id,
    game_system,
    name,
    data,
    image_url: str(fd, "image_url"),
    active: fd.get("active") !== "false",
    updated_at: new Date().toISOString(),
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  // Sincronizar rasgos de texto a rule_features
  for (let i = 0; i < features.length; i++) {
    const fid = `${id}-feat-${i + 1}`;
    await supabase.from("rule_features").upsert({
      id: fid,
      game_system,
      name: features[i].slice(0, 80),
      description: features[i],
      source: "class",
      data: { id: fid, name: features[i].slice(0, 80), description: features[i], source: "class" },
      active: true,
      updated_at: new Date().toISOString(),
    });
  }

  invalidateRulesCache(game_system as GameSystemId);
  revalidatePath(ADMIN);
  redirect(withMsg(`/admin/reglas/class/${id}`, "ok", "Clase guardada."));
}

export async function upsertRuleSpecies(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "id");
  const game_system = str(fd, "game_system");
  const name = str(fd, "name");
  const back = str(fd, "back") || ADMIN;
  if (!id || !game_system || !name) redirect(withMsg(back, "err", "Faltan campos."));

  const traits = (str(fd, "traits_text") || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);
  const skillNotes = (str(fd, "skill_notes") || "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean);

  const data: Record<string, unknown> = {
    id,
    name,
    notes: str(fd, "notes") || undefined,
    size: str(fd, "size") || undefined,
    movement: str(fd, "movement") ? Math.round(num(fd, "movement")) : undefined,
    languages: (str(fd, "languages") || "")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean),
    traits,
    skillNotes,
    featureIds: [...traits, ...skillNotes].map((_, i) => `${id}-trait-${i + 1}`),
  };
  const advanced = str(fd, "data_json");
  if (advanced) Object.assign(data, parseDataJson(advanced, back));

  const { error } = await supabase.from("rule_species").upsert({
    id,
    game_system,
    name,
    data,
    image_url: str(fd, "image_url"),
    active: fd.get("active") !== "false",
    updated_at: new Date().toISOString(),
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));

  const all = [...traits, ...skillNotes];
  for (let i = 0; i < all.length; i++) {
    const fid = `${id}-trait-${i + 1}`;
    await supabase.from("rule_features").upsert({
      id: fid,
      game_system,
      name: all[i].slice(0, 80),
      description: all[i],
      source: "species",
      data: { id: fid, name: all[i].slice(0, 80), description: all[i], source: "species" },
      active: true,
      updated_at: new Date().toISOString(),
    });
  }

  invalidateRulesCache(game_system as GameSystemId);
  revalidatePath(ADMIN);
  redirect(withMsg(`/admin/reglas/class/${id}?kind=species`, "ok", "Especie guardada."));
}

export async function upsertRuleFeature(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "id");
  const game_system = str(fd, "game_system");
  const name = str(fd, "name");
  const back = str(fd, "back") || ADMIN;
  if (!id || !game_system || !name) redirect(withMsg(back, "err", "Faltan campos."));
  const source = str(fd, "source") || "general";
  const description = str(fd, "description");
  const data = { id, name, description, source };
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
  const back = str(fd, "back") || ADMIN;
  const allowed = ["rule_items", "rule_spells", "rule_classes", "rule_species", "rule_features"];
  if (!table || !allowed.includes(table) || !id) redirect(withMsg(back, "err", "Parámetros inválidos."));
  const { error } = await supabase.from(table).update({ active, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  invalidateRulesCache();
  revalidatePath(ADMIN);
  redirect(withMsg(back, "ok", active ? "Activado." : "Desactivado (soft)."));
}
