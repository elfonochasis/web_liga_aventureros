from pathlib import Path

p = Path(r"c:\Users\elfon\Documents\Proyecto\Liga Aventureros\web_liga_aventureros\lib\rules\foundry\import.ts")
t = p.read_text(encoding="utf-8").replace("\r\n", "\n")

t = t.replace(
    'import { foldName, matchKey } from "./names";',
    'import { classMatchesToken, foldName, matchKey, spellMatchKey } from "./names";',
    1,
)

old_else = '''    } else {
      unmatchedCatalog.push({ table: old.table, id: old.id, name: old.name, system: old.system });
    }'''
new_else = '''    } else if (old.table === "rule_spells") {
      // Foundry parte «Detectar magia» en variantes por clase; solo emparejar si hay una.
      const hits = incoming.filter(
        (r) => r.table === "rule_spells" && r.system === old.system && spellMatchKey(r.name) === spellMatchKey(old.name),
      );
      if (hits.length === 1) {
        idMap.set(stamp, hits[0].id);
        matchedOld.add(stamp);
        matched += 1;
        created = Math.max(0, created - 1);
      } else {
        unmatchedCatalog.push({ table: old.table, id: old.id, name: old.name, system: old.system });
      }
    } else {
      unmatchedCatalog.push({ table: old.table, id: old.id, name: old.name, system: old.system });
    }'''
if old_else not in t:
    raise SystemExit("pair else missing")
t = t.replace(old_else, new_else, 1)

start = t.index("async function unmatchedHeroes(")
end = t.index("function totalsOf")
new_un = '''function pickFoundrySpell(
  incoming: MappedRow[],
  system: string,
  name: string,
  heroClass?: string | null,
): string | undefined {
  const spells = incoming.filter((r) => r.table === "rule_spells" && r.system === system);
  const exact = spells.find((r) => matchKey(r.name) === matchKey(name));
  if (exact) return exact.id;
  const cands = spells.filter((r) => spellMatchKey(r.name) === spellMatchKey(name));
  if (cands.length === 1) return cands[0].id;
  if (!cands.length || !heroClass) return undefined;
  const byClass = cands.filter((r) =>
    (r.spell?.lists ?? []).some((list) => classMatchesToken({ id: list, name: list }, heroClass)),
  );
  if (byClass.length === 1) return byClass[0].id;
  if (byClass.length > 1) {
    const preferred = byClass.find((r) => (r.spell?.lists ?? []).includes(matchKey(heroClass)));
    return preferred?.id ?? byClass[0].id;
  }
  return undefined;
}

async function unmatchedHeroes(
  supabase: SupabaseClient,
  existing: CatalogSnap[],
  idMap: Map<string, string>,
  incoming: MappedRow[],
): Promise<FoundryPreview["unmatchedHeroRefs"]> {
  const [{ data: inv }, { data: spells }, { data: heroes }] = await Promise.all([
    supabase.from("hero_inventory").select("hero_id, catalog_id, name"),
    supabase.from("hero_spells").select("hero_id, catalog_id"),
    supabase.from("heroes").select("id, name, game_system, class"),
  ]);
  const heroName = new Map((heroes ?? []).map((h) => [h.id as string, h.name as string]));
  const heroSys = new Map((heroes ?? []).map((h) => [h.id as string, h.game_system as string]));
  const heroClass = new Map((heroes ?? []).map((h) => [h.id as string, h.class as string]));
  const itemById = new Map(existing.filter((e) => e.table === "rule_items").map((e) => [e.id, e]));
  const spellById = new Map(existing.filter((e) => e.table === "rule_spells").map((e) => [e.id, e]));
  const itemByName = new Map(
    incoming.filter((r) => r.table === "rule_items").map((r) => [`${r.system}|${matchKey(r.name)}`, r.id]),
  );
  const out: FoundryPreview["unmatchedHeroRefs"] = [];
  for (const row of inv ?? []) {
    const cid = row.catalog_id as string | null;
    if (!cid) continue;
    if (idMap.has(`rule_items|${cid}`)) continue;
    const sys = itemById.get(cid)?.system ?? heroSys.get(row.hero_id as string);
    const name = String(row.name ?? itemById.get(cid)?.name ?? cid);
    if (sys && itemByName.has(`${sys}|${matchKey(name)}`)) continue;
    out.push({
      hero: heroName.get(row.hero_id as string) ?? String(row.hero_id),
      catalog_id: cid,
      name,
      kind: "item",
    });
  }
  for (const row of spells ?? []) {
    const cid = row.catalog_id as string;
    if (!cid) continue;
    if (idMap.has(`rule_spells|${cid}`)) continue;
    const old = spellById.get(cid);
    const sys = old?.system ?? heroSys.get(row.hero_id as string);
    const name = old?.name ?? cid;
    if (sys && pickFoundrySpell(incoming, sys, name, heroClass.get(row.hero_id as string))) continue;
    out.push({
      hero: heroName.get(row.hero_id as string) ?? String(row.hero_id),
      catalog_id: cid,
      name,
      kind: "spell",
    });
  }
  return out;
}

'''
t = t[:start] + new_un + t[end:]

t = t.replace(
    "unmatchedHeroes(supabase, existing, pairs.idMap)",
    "unmatchedHeroes(supabase, existing, pairs.idMap, rows)",
)

start = t.index("async function remapSpells(")
end = t.index("async function remapShop(")
new_sp = '''async function remapSpells(supabase: SupabaseClient, idMap: Map<string, string>, incoming: MappedRow[]) {
  const { data, error } = await supabase.from("hero_spells").select("id, catalog_id, hero_id");
  if (error) throw new Error(error.message);
  const { data: heroes } = await supabase.from("heroes").select("id, game_system, class");
  const sysOf = new Map((heroes ?? []).map((h) => [h.id as string, h.game_system as string]));
  const classOf = new Map((heroes ?? []).map((h) => [h.id as string, h.class as string]));
  const { data: oldSpells } = await supabase.from("rule_spells").select("id, name, game_system");
  const oldName = new Map((oldSpells ?? []).map((s) => [s.id as string, s]));
  let n = 0;
  for (const row of data ?? []) {
    const cid = row.catalog_id as string;
    let next = remapId(idMap, "rule_spells", cid);
    if (next === cid) {
      const old = oldName.get(cid);
      const sys = (old?.game_system as string | undefined) ?? sysOf.get(row.hero_id as string);
      const name = (old?.name as string | undefined) ?? cid;
      const guess = sys ? pickFoundrySpell(incoming, sys, name, classOf.get(row.hero_id as string)) : undefined;
      if (guess) next = guess;
    }
    if (next && next !== cid) {
      const { error: upErr } = await supabase.from("hero_spells").update({ catalog_id: next }).eq("id", row.id);
      if (upErr) throw new Error(upErr.message);
      n += 1;
    }
  }
  return n;
}

'''
t = t[:start] + new_sp + t[end:]

p.write_text(t.replace("\n", "\r\n"), encoding="utf-8")
print("patched", p)
print("pick", "function pickFoundrySpell" in t)
print("calls", t.count("unmatchedHeroes(supabase, existing, pairs.idMap, rows)"))
