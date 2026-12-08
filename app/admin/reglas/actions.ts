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

/** Importa catálogos JSON a las tablas rule_*. */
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
    description: str(fd, "description"),
    image_url: str(fd, "image_url"),
    active: fd.get("active") !== "false",
    updated_at: new Date().toISOString(),
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  invalidateRulesCache(game_system as GameSystemId);
  revalidatePath(ADMIN);
  redirect(withMsg(back, "ok", "Objeto guardado."));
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

  const { error } = await supabase.from("rule_spells").upsert({
    id,
    game_system,
    name,
    level: Math.round(num(fd, "level", 1)),
    lists,
    range: str(fd, "range"),
    duration: str(fd, "duration"),
    description: str(fd, "description"),
    image_url: str(fd, "image_url"),
    active: fd.get("active") !== "false",
    updated_at: new Date().toISOString(),
  });
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  invalidateRulesCache(game_system as GameSystemId);
  revalidatePath(ADMIN);
  redirect(withMsg(back, "ok", "Conjuro guardado."));
}

export async function upsertRuleClass(fd: FormData) {
  const { supabase } = await admin();
  const id = str(fd, "id");
  const game_system = str(fd, "game_system");
  const name = str(fd, "name");
  const back = str(fd, "back") || ADMIN;
  if (!id || !game_system || !name) redirect(withMsg(back, "err", "Faltan campos."));
  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(str(fd, "data_json") || "{}") as Record<string, unknown>;
  } catch {
    redirect(withMsg(back, "err", "JSON de clase inválido."));
  }
  data.id = id;
  data.name = name;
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
  invalidateRulesCache(game_system as GameSystemId);
  revalidatePath(ADMIN);
  redirect(withMsg(back, "ok", "Clase guardada."));
}

export async function setRuleActive(fd: FormData) {
  const { supabase } = await admin();
  const table = str(fd, "table");
  const id = str(fd, "id");
  const active = fd.get("active") !== "false";
  const back = str(fd, "back") || ADMIN;
  const allowed = ["rule_items", "rule_spells", "rule_classes", "rule_species"];
  if (!table || !allowed.includes(table) || !id) redirect(withMsg(back, "err", "Parámetros inválidos."));
  const { error } = await supabase.from(table).update({ active, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) redirect(withMsg(back, "err", humanError(error.message)));
  invalidateRulesCache();
  revalidatePath(ADMIN);
  redirect(withMsg(back, "ok", active ? "Activado." : "Desactivado (soft)."));
}
