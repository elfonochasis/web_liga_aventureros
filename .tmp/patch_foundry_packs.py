from pathlib import Path

p = Path("lib/rules/foundry/import.ts")
t = p.read_text(encoding="utf-8")
old = '''  let n = 0;
  for (const table of ["equipment_pack_presets", "league_equipment_packs"] as const) {
    const { data, error } = await supabase.from(table).select("id, game_system, items, class_ids");
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      const sys = String(row.game_system ?? "aventuras");
      const rewritten = rewritePackItems(row.items, sys, itemByName, idMap);
      const classes = remapIdList(row.class_ids, "rule_classes", idMap, classExtra);
      if (rewritten.changed || classes.changed) {
        const { error: upErr } = await supabase
          .from(table)
          .update({ items: rewritten.items, class_ids: classes.ids })
          .eq("id", row.id);
        if (upErr) throw new Error(upErr.message);
        n += 1;
      }
    }
  }'''
new = '''  let n = 0;
  const { data: presetPacks, error: presetErr } = await supabase
    .from("equipment_pack_presets")
    .select("id, game_system, items, class_ids");
  if (presetErr) throw new Error(presetErr.message);
  for (const row of presetPacks ?? []) {
    const sys = String(row.game_system ?? "aventuras");
    const rewritten = rewritePackItems(row.items, sys, itemByName, idMap);
    const classes = remapIdList(row.class_ids, "rule_classes", idMap, classExtra);
    if (rewritten.changed || classes.changed) {
      const { error: upErr } = await supabase
        .from("equipment_pack_presets")
        .update({ items: rewritten.items, class_ids: classes.ids })
        .eq("id", row.id);
      if (upErr) throw new Error(upErr.message);
      n += 1;
    }
  }

  const { data: leagueRows } = await supabase.from("leagues").select("id, game_system");
  const leagueSys = new Map((leagueRows ?? []).map((l) => [l.id as string, String(l.game_system ?? "aventuras")]));
  const { data: leaguePacks, error: lpErr } = await supabase
    .from("league_equipment_packs")
    .select("id, league_id, items, class_ids");
  if (lpErr) throw new Error(lpErr.message);
  for (const row of leaguePacks ?? []) {
    const sys = leagueSys.get(row.league_id as string) ?? "aventuras";
    const rewritten = rewritePackItems(row.items, sys, itemByName, idMap);
    const classes = remapIdList(row.class_ids, "rule_classes", idMap, classExtra);
    if (rewritten.changed || classes.changed) {
      const { error: upErr } = await supabase
        .from("league_equipment_packs")
        .update({ items: rewritten.items, class_ids: classes.ids })
        .eq("id", row.id);
      if (upErr) throw new Error(upErr.message);
      n += 1;
    }
  }'''
if old not in t:
    raise SystemExit("pattern not found")
p.write_text(t.replace(old, new, 1), encoding="utf-8")
print("patched")
