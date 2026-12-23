from pathlib import Path

p = Path("app/jugador/actions.ts")
t = p.read_text(encoding="utf-8")
old = '''  const { data: hero } = await supabase.from("heroes").select("game_system").eq("id", heroId).maybeSingle();
  const { findItem } = await import("@/lib/rules");
  const item = findItem(hero?.game_system, catalogId);
  if (!item) redirect(withMsg(back, "err", "Ese objeto no está en el catálogo."));
  if (item.kind === "custom") {
    redirect(withMsg(back, "err", "Los objetos personalizados solo los añade el Consejo."));
  }'''
new = '''  const { data: hero } = await supabase
    .from("heroes")
    .select("game_system, class, attr_str, attr_dex, attr_con, attr_int, attr_wis, attr_cha")
    .eq("id", heroId)
    .maybeSingle();
  const { findItem, canUseItem, findHeroClass } = await import("@/lib/rules");
  const { hydrateRules } = await import("@/lib/rules/db");
  await hydrateRules();
  const item = findItem(hero?.game_system, catalogId);
  if (!item) redirect(withMsg(back, "err", "Ese objeto no está en el catálogo."));
  if (item.kind === "custom") {
    redirect(withMsg(back, "err", "Los objetos personalizados solo los añade el Consejo."));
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
    if (!use.ok) redirect(withMsg(back, "err", use.reason));
  }'''
if old not in t:
    raise SystemExit("addInventoryItem block not found")
p.write_text(t.replace(old, new, 1), encoding="utf-8")
print("action patched")
