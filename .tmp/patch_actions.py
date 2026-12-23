from pathlib import Path

# --- jugador/actions.ts ---
p = Path("app/jugador/actions.ts")
t = p.read_text(encoding="utf-8")
t = t.replace(
    'import { humanError, num, str, withMsg } from "@/lib/format";',
    'import { formBack, humanError, num, str, withMsg } from "@/lib/format";',
    1,
)

old = '''  if (inv.length) {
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
  }'''
new = '''  if (inv.length) {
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
  }'''
if old not in t:
    raise SystemExit("jugador inventory block missing")
t = t.replace(old, new, 1)

old = '  await supabase.from("hero_inventory").update({ equipped }).eq("id", itemId).eq("hero_id", heroId);'
new = '''  const { error: eqErr } = await supabase.from("hero_inventory").update({ equipped }).eq("id", itemId).eq("hero_id", heroId);
  if (eqErr) redirect(withMsg(back, "err", humanError(eqErr.message)));'''
if old not in t:
    raise SystemExit("toggle equipped missing")
t = t.replace(old, new, 1)

old = '''export async function setEpitaph(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${id}`;
  const { error } = await supabase
    .from("heroes")
    .update({ epitaph: str(fd, "epitaph"), backstory: str(fd, "backstory") })
    .eq("id", id);'''
new = '''export async function setEpitaph(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const back = `${HOME}/heroes/${id}`;
  const { error } = await supabase
    .from("heroes")
    .update({ epitaph: str(fd, "epitaph"), backstory: str(fd, "backstory") })
    .eq("id", id)
    .eq("owner_id", user.id);'''
if old not in t:
    raise SystemExit("setEpitaph missing")
t = t.replace(old, new, 1)

old = '''export async function retireHero(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error } = await supabase.from("heroes").update({ status: "retirado" }).eq("id", id).eq("status", "activo");'''
new = '''export async function retireHero(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error } = await supabase.from("heroes").update({ status: "retirado" }).eq("id", id).eq("owner_id", user.id).eq("status", "activo");'''
if old not in t:
    raise SystemExit("retireHero missing")
t = t.replace(old, new, 1)

old = '''export async function unretireHero(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error } = await supabase.from("heroes").update({ status: "activo", retired_at: null }).eq("id", id).eq("status", "retirado");'''
new = '''export async function unretireHero(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error } = await supabase.from("heroes").update({ status: "activo", retired_at: null }).eq("id", id).eq("owner_id", user.id).eq("status", "retirado");'''
if old not in t:
    raise SystemExit("unretireHero missing")
t = t.replace(old, new, 1)

old = '''export async function deleteHero(fd: FormData) {
  const { supabase } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error, count } = await supabase.from("heroes").delete({ count: "exact" }).eq("id", id);'''
new = '''export async function deleteHero(fd: FormData) {
  const { supabase, user } = await requireRole("any", HOME);
  const id = str(fd, "hero_id")!;
  const { error, count } = await supabase.from("heroes").delete({ count: "exact" }).eq("id", id).eq("owner_id", user.id);'''
if old not in t:
    raise SystemExit("deleteHero missing")
t = t.replace(old, new, 1)

old = '  const back = str(fd, "back") || HOME;'
new = '  const back = formBack(fd, HOME);'
if old not in t:
    raise SystemExit("updateProfile back missing")
t = t.replace(old, new, 1)

p.write_text(t, encoding="utf-8")
print("jugador actions patched")

# --- director/actions.ts ---
p = Path("app/director/actions.ts")
t = p.read_text(encoding="utf-8")

old = "  if (pdfUrl) redirect(pdfUrl);"
new = '''  if (pdfUrl) {
    try {
      const u = new URL(pdfUrl);
      if (u.protocol !== "https:" && u.protocol !== "http:") {
        redirect(withMsg(HOME, "err", "El PDF de esta misión no tiene una URL válida."));
      }
    } catch {
      redirect(withMsg(HOME, "err", "El PDF de esta misión no tiene una URL válida."));
    }
    redirect(pdfUrl);
  }'''
if old not in t:
    raise SystemExit("pdfUrl missing")
t = t.replace(old, new, 1)

old = '''  const { error } = await supabase.from("adventure_assignments").update({ status }).eq("id", id).in("group_id", gids);
  if (error) redirect(withMsg(HOME, "err", humanError(error.message)));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "Estado de la misión actualizado."));'''
new = '''  const { error, count } = await supabase.from("adventure_assignments").update({ status }, { count: "exact" }).eq("id", id).in("group_id", gids);
  if (error) redirect(withMsg(HOME, "err", humanError(error.message)));
  if (!count) redirect(withMsg(HOME, "err", "Esa misión no está despachada a tus compañías."));
  revalidatePath(HOME);
  redirect(withMsg(HOME, "ok", "Estado de la misión actualizado."));'''
if old not in t:
    raise SystemExit("assignment status missing")
t = t.replace(old, new, 1)

old = '''    // Acumular PX/oro y, si sobreviven, abrir edición post-misión (validated=false).
    for (const u of upserts) {
      const { data: hero } = await supabase
        .from("heroes")
        .select("id, xp, gold, status, owner_id, name")
        .eq("id", u.hero_id)
        .maybeSingle();
      if (!hero || hero.status === "caido") continue;
      const patch: {
        xp: number;
        gold?: number;
        status?: string;
        died_at?: string;
        death_cause?: string | null;
        validated?: boolean;
        validated_by?: null;
        validated_at?: null;
      } = {
        xp: Number(hero.xp ?? 0) + u.xp_gained,
      };
      if (u.treasure_gold > 0) patch.gold = Number(hero.gold ?? 0) + u.treasure_gold;
      if (u.died) {
        patch.status = "caido";
        patch.died_at = new Date().toISOString();
        patch.death_cause = u.death_cause;
      } else {
        patch.validated = false;
        patch.validated_by = null;
        patch.validated_at = null;
      }
      await supabase.from("heroes").update(patch).eq("id", u.hero_id);
      if (!u.died && hero.owner_id) {
        await notifyUser(supabase, {
          userId: hero.owner_id,
          kind: "hero_post_mission",
          title: `Tras la misión · ${hero.name}`,
          body: "La gesta está sellada: puedes ajustar equipo, oro o nivel. Tu Director deberá volver a validar la hoja.",
          href: `/jugador/heroes/${u.hero_id}`,
          refType: "hero",
          refId: u.hero_id,
        });
      }
    }'''
new = '''    // PX/oro/nivel/muerte los aplica el trigger apply_validated_report.
    // Aquí solo se reabre la hoja de los supervivientes y se avisa al dueño.
    for (const u of upserts) {
      const { data: hero } = await supabase
        .from("heroes")
        .select("id, status, owner_id, name")
        .eq("id", u.hero_id)
        .maybeSingle();
      if (!hero || u.died || hero.status === "caido") continue;
      const { error: heroErr } = await supabase
        .from("heroes")
        .update({ validated: false, validated_by: null, validated_at: null })
        .eq("id", u.hero_id);
      if (heroErr) redirect(withMsg(back, "err", humanError(heroErr.message)));
      if (hero.owner_id) {
        await notifyUser(supabase, {
          userId: hero.owner_id,
          kind: "hero_post_mission",
          title: `Tras la misión · ${hero.name}`,
          body: "La gesta está sellada: puedes ajustar equipo, oro o nivel. Tu Director deberá volver a validar la hoja.",
          href: `/jugador/heroes/${u.hero_id}`,
          refType: "hero",
          refId: u.hero_id,
        });
      }
    }'''
if old not in t:
    raise SystemExit("validate loop missing")
t = t.replace(old, new, 1)

old = '''  if (!report) redirect(withMsg(back, "err", "Solo puedes valorar informes ya validados."));

  const { error } = await supabase.from("mission_feedback").upsert('''
new = '''  if (!report) redirect(withMsg(back, "err", "Solo puedes valorar informes ya validados."));

  const { data: group } = await supabase.from("groups").select("director_id").eq("id", report.group_id).maybeSingle();
  if (group?.director_id !== user.id) {
    redirect(withMsg(back, "err", "Solo el Director de esa compañía puede valorar esta gesta."));
  }

  const { error } = await supabase.from("mission_feedback").upsert('''
if old not in t:
    raise SystemExit("feedback gate missing")
t = t.replace(old, new, 1)

p.write_text(t, encoding="utf-8")
print("director actions patched")

# --- reglas ---
p = Path("app/admin/reglas/actions.ts")
t = p.read_text(encoding="utf-8")
t = t.replace(
    'import { humanError, num, str, withMsg } from "@/lib/format";',
    'import { formBack, humanError, num, str, withMsg } from "@/lib/format";',
    1,
)
n = t.count('const back = str(fd, "back") || ADMIN;')
if n < 1:
    raise SystemExit("no back lines")
t = t.replace('const back = str(fd, "back") || ADMIN;', "const back = formBack(fd, ADMIN);")
p.write_text(t, encoding="utf-8")
print("reglas patched", n)
