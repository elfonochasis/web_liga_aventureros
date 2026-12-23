/**

 * Preview e importación de compendios Foundry → rule_* + remapeo de IDs.

 * Solo packs jugables; escritura con cliente de servidor (admin o service role).

 */

import type { SupabaseClient } from "@supabase/supabase-js";

import { supabaseUrl } from "@/lib/supabase/env";

import { invalidateRulesCache } from "../db";

import type { GameSystemId } from "../types";

import { classifyPackFolder } from "./packs";

import { foundryImgToZipPath, mapFoundryDoc, type MappedRow } from "./map";

import { classMatchesToken, foldName, matchKey, spellMatchKey } from "./names";

import { fetchFoundryZip, stripZipRoot, type ZipFiles } from "./zip";



export type FoundryPreview = {

  packs: { folder: string; system: GameSystemId; kind: string; count: number }[];

  totals: Record<string, number>;

  matched: number;

  created: number;

  unmatchedCatalog: { table: string; id: string; name: string; system: string }[];

  unmatchedHeroRefs: { hero: string; catalog_id: string; name: string; kind: "item" | "spell" }[];

};



export type FoundryImportReport = FoundryPreview & {

  upserted: number;

  remappedInventory: number;

  remappedSpells: number;

  remappedShop: number;

  remappedPacks: number;

  deletedLegacy: number;

  iconsUploaded: number;

  keptAdmin: number;

};



type CatalogSnap = {

  table: MappedRow["table"];

  id: string;

  name: string;

  system: string;

};



function zipFile(files: ZipFiles, rel: string): Buffer | undefined {

  for (const [path, data] of files) {

    if (stripZipRoot(path) === rel) return data;

  }

  return undefined;

}



/** Lee packs jugables del zip y mapea cada JSON. */

export function parsePlayablePacks(files: ZipFiles): {

  rows: MappedRow[];

  packs: FoundryPreview["packs"];

} {

  const rows: MappedRow[] = [];

  const packs: FoundryPreview["packs"] = [];

  const counts = new Map<string, FoundryPreview["packs"][number]>();



  for (const [path, data] of files) {

    const rel = stripZipRoot(path);

    const m = /^src\/packs\/([^/]+)\/([^/]+\.json)$/.exec(rel);

    if (!m) continue;

    const pack = classifyPackFolder(m[1]);

    if (!pack) continue;

    let doc: unknown;

    try {

      doc = JSON.parse(data.toString("utf8"));

    } catch {

      continue;

    }

    const mapped = mapFoundryDoc(doc as never, pack.system, pack.kind);

    if (!mapped) continue;

    rows.push(mapped);

    const prev = counts.get(pack.folder);

    if (prev) prev.count += 1;

    else {

      const entry = { folder: pack.folder, system: pack.system, kind: pack.kind, count: 1 };

      counts.set(pack.folder, entry);

      packs.push(entry);

    }

  }

  packs.sort((a, b) => a.folder.localeCompare(b.folder));

  return { rows, packs };

}



/**
 * PostgREST corta en 1000 filas; el catálogo de conjuros ya supera ese tope.
 * Se pagina con orden estable para no perder altas, emparejamientos ni remapeos.
 */
async function fetchAllRows<T extends Record<string, unknown>>(
  supabase: SupabaseClient,
  table: string,
  columns: string,
): Promise<T[]> {
  const page = 1000;
  const out: T[] = [];
  for (let from = 0; ; from += page) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
      .order("id")
      .range(from, from + page - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as unknown as T[];
    out.push(...rows);
    if (rows.length < page) break;
  }
  return out;

}



async function loadCatalog(supabase: SupabaseClient): Promise<CatalogSnap[]> {

  const tables: MappedRow["table"][] = [

    "rule_items",

    "rule_spells",

    "rule_classes",

    "rule_species",

    "rule_features",

  ];

  const out: CatalogSnap[] = [];

  for (const table of tables) {

    const data = await fetchAllRows<{ id: string; name: string; game_system: string }>(

      supabase,

      table,

      "id, name, game_system",

    );

    for (const row of data) {

      out.push({

        table,

        id: row.id,

        name: row.name,

        system: row.game_system,

      });

    }

  }

  return out;

}



function pairKey(table: string, system: string, name: string) {

  return `${table}|${system}|${matchKey(name)}`;

}



/** Empareja filas viejas con Foundry por tabla + sistema + nombre. */

function buildPairs(existing: CatalogSnap[], incoming: MappedRow[]) {

  const byFoundry = new Map<string, MappedRow>();

  const incomingByName = new Map<string, MappedRow>();

  for (const row of incoming) {

    byFoundry.set(`${row.table}|${row.id}`, row);

    incomingByName.set(pairKey(row.table, row.system, row.name), row);

  }



  const idMap = new Map<string, string>(); // `${table}|oldId` → newId

  const matchedOld = new Set<string>();

  let matched = 0;

  let created = 0;

  const unmatchedCatalog: FoundryPreview["unmatchedCatalog"] = [];



  for (const row of incoming) {

    const already = existing.find((e) => e.table === row.table && e.id === row.id);

    if (already) {

      matched += 1;

      idMap.set(`${row.table}|${already.id}`, row.id);

      matchedOld.add(`${row.table}|${already.id}`);

    } else {

      created += 1;

    }

  }



  for (const old of existing) {

    const stamp = `${old.table}|${old.id}`;

    if (matchedOld.has(stamp)) continue;

    if (byFoundry.has(stamp)) continue;

    const hit = incomingByName.get(pairKey(old.table, old.system, old.name));

    if (hit) {

      idMap.set(stamp, hit.id);

      matchedOld.add(stamp);

      matched += 1;

      created = Math.max(0, created - 1);

    } else if (old.table === "rule_spells") {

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

    }

  }



  return { idMap, matched, created, unmatchedCatalog };

}



function pickFoundrySpell(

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



function totalsOf(rows: MappedRow[]): Record<string, number> {

  const totals: Record<string, number> = {};

  for (const r of rows) totals[r.table] = (totals[r.table] ?? 0) + 1;

  return totals;

}



export async function previewFoundryImport(supabase: SupabaseClient): Promise<FoundryPreview> {

  const files = await fetchFoundryZip();

  const { rows, packs } = parsePlayablePacks(files);

  const existing = await loadCatalog(supabase);

  const pairs = buildPairs(existing, rows);

  const unmatchedHeroRefs = await unmatchedHeroes(supabase, existing, pairs.idMap, rows);

  return {

    packs,

    totals: totalsOf(rows),

    matched: pairs.matched,

    created: pairs.created,

    unmatchedCatalog: pairs.unmatchedCatalog,

    unmatchedHeroRefs,

  };

}



function chunked<T>(arr: T[], size: number): T[][] {

  const out: T[][] = [];

  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));

  return out;

}



async function uploadIcons(

  supabase: SupabaseClient,

  files: ZipFiles,

  rows: MappedRow[],

): Promise<{ urls: Map<string, string>; uploaded: number }> {

  const urls = new Map<string, string>();

  let uploaded = 0;

  const seen = new Set<string>();

  for (const row of rows) {

    const zipPath = foundryImgToZipPath(row.img);

    if (!zipPath || seen.has(zipPath)) continue;

    seen.add(zipPath);

    const data = zipFile(files, zipPath);

    if (!data) continue;

    const storagePath = `foundry/${zipPath.replace(/^icons\//, "")}`;

    const { error } = await supabase.storage.from("rule-assets").upload(storagePath, data, {

      contentType: "image/svg+xml",

      upsert: true,

      cacheControl: "31536000",

    });

    if (error) continue;

    const publicUrl = `${supabaseUrl()}/storage/v1/object/public/rule-assets/${storagePath}`;

    urls.set(zipPath, publicUrl);

    uploaded += 1;

  }

  return { urls, uploaded };

}



function imageUrlFor(row: MappedRow, urls: Map<string, string>): string | null {

  const zipPath = foundryImgToZipPath(row.img);

  return zipPath ? urls.get(zipPath) ?? null : null;

}



function itemRecord(row: MappedRow, urls: Map<string, string>) {

  const item = row.item!;

  const image_url = imageUrlFor(row, urls);

  const data = {

    ...item,

    foundryImg: row.img,

    imageUrl: image_url ?? undefined,

  };

  return {

    id: row.id,

    game_system: row.system,

    kind: item.kind,

    name: item.name,

    cost: item.costGold ?? null,

    damage: item.damage ?? null,

    ac: item.acAme ?? null,

    ac_bonus: item.acBonus ?? null,

    ac_ame: item.acAme ?? null,

    ve: item.encumbrance ?? null,

    tags: item.tags ?? [],

    description: item.notes ?? null,

    game_icon: row.gameIcon,

    image_url,

    data,

    active: true,

    updated_at: new Date().toISOString(),

  };

}



function spellRecord(row: MappedRow, urls: Map<string, string>) {

  const spell = row.spell!;

  const image_url = imageUrlFor(row, urls);

  return {

    id: row.id,

    game_system: row.system,

    name: spell.name,

    level: spell.level,

    lists: spell.lists,

    range: spell.range ?? null,

    duration: spell.duration ?? null,

    description: spell.description ?? null,

    game_icon: row.gameIcon,

    image_url,

    data: { ...spell, foundryImg: row.img, imageUrl: image_url ?? undefined },

    active: true,

    updated_at: new Date().toISOString(),

  };

}



function classRecord(row: MappedRow, urls: Map<string, string>) {

  const cls = row.cls!;

  const image_url = imageUrlFor(row, urls);

  return {

    id: row.id,

    game_system: row.system,

    name: cls.name,

    image_url,

    data: { ...cls, foundryImg: row.img, imageUrl: image_url ?? undefined },

    active: true,

    updated_at: new Date().toISOString(),

  };

}



function speciesRecord(row: MappedRow, urls: Map<string, string>) {

  const species = row.species!;

  const image_url = imageUrlFor(row, urls);

  return {

    id: row.id,

    game_system: row.system,

    name: species.name,

    image_url,

    data: { ...species, foundryImg: row.img, imageUrl: image_url ?? undefined },

    active: true,

    updated_at: new Date().toISOString(),

  };

}



function featureRecord(row: MappedRow, urls: Map<string, string>) {

  const feature = row.feature!;

  const image_url = imageUrlFor(row, urls);

  return {

    id: row.id,

    game_system: row.system,

    name: feature.name,

    description: feature.description ?? null,

    source: feature.source,

    game_icon: row.gameIcon,

    image_url,

    data: { ...feature, foundryImg: row.img, imageUrl: image_url ?? undefined },

    active: true,

    updated_at: new Date().toISOString(),

  };

}



async function upsertAll(supabase: SupabaseClient, rows: MappedRow[], urls: Map<string, string>) {

  const groups: [MappedRow["table"], Record<string, unknown>[]][] = [

    ["rule_items", rows.filter((r) => r.table === "rule_items").map((r) => itemRecord(r, urls))],

    ["rule_spells", rows.filter((r) => r.table === "rule_spells").map((r) => spellRecord(r, urls))],

    ["rule_classes", rows.filter((r) => r.table === "rule_classes").map((r) => classRecord(r, urls))],

    ["rule_species", rows.filter((r) => r.table === "rule_species").map((r) => speciesRecord(r, urls))],

    ["rule_features", rows.filter((r) => r.table === "rule_features").map((r) => featureRecord(r, urls))],

  ];

  let upserted = 0;

  for (const [table, records] of groups) {

    for (const chunk of chunked(records, 80)) {

      const { error } = await supabase.from(table).upsert(chunk, { onConflict: "id" });

      if (error) throw new Error(`${table}: ${error.message}`);

      upserted += chunk.length;

    }

  }

  return upserted;

}



function remapId(idMap: Map<string, string>, table: MappedRow["table"], id: string | null | undefined) {

  if (!id) return id ?? null;

  return idMap.get(`${table}|${id}`) ?? id;

}



async function remapInventory(supabase: SupabaseClient, idMap: Map<string, string>, incoming: MappedRow[]) {

  const { data, error } = await supabase.from("hero_inventory").select("id, catalog_id, name, hero_id");

  if (error) throw new Error(error.message);

  const { data: heroes } = await supabase.from("heroes").select("id, game_system");

  const sysOf = new Map((heroes ?? []).map((h) => [h.id as string, h.game_system as string]));

  const byName = new Map<string, string>();

  for (const row of incoming.filter((r) => r.table === "rule_items")) {

    byName.set(`${row.system}|${matchKey(row.name)}`, row.id);

  }

  let n = 0;

  for (const row of data ?? []) {

    const cid = row.catalog_id as string | null;

    let next = cid ? remapId(idMap, "rule_items", cid) : null;

    if ((!next || next === cid) && row.name) {

      const sys = sysOf.get(row.hero_id as string);

      const guess = sys ? byName.get(`${sys}|${matchKey(String(row.name))}`) : undefined;

      if (guess) next = guess;

    }

    if (next && next !== cid) {

      const { error: upErr } = await supabase.from("hero_inventory").update({ catalog_id: next }).eq("id", row.id);

      if (upErr) throw new Error(upErr.message);

      n += 1;

    }

  }

  return n;

}



async function remapSpells(supabase: SupabaseClient, idMap: Map<string, string>, incoming: MappedRow[]) {

  const { data, error } = await supabase.from("hero_spells").select("id, catalog_id, hero_id");

  if (error) throw new Error(error.message);

  const { data: heroes } = await supabase.from("heroes").select("id, game_system, class");

  const sysOf = new Map((heroes ?? []).map((h) => [h.id as string, h.game_system as string]));

  const classOf = new Map((heroes ?? []).map((h) => [h.id as string, h.class as string]));

  const oldSpells = await fetchAllRows<{ id: string; name: string; game_system: string }>(

    supabase,

    "rule_spells",

    "id, name, game_system",

  );

  const oldName = new Map(oldSpells.map((s) => [s.id, s]));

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



async function remapShop(supabase: SupabaseClient, idMap: Map<string, string>) {

  const { data, error } = await supabase.from("league_shop_listings").select("id, catalog_item_id");

  if (error) throw new Error(error.message);

  let n = 0;

  for (const row of data ?? []) {

    const cid = row.catalog_item_id as string | null;

    const next = remapId(idMap, "rule_items", cid);

    if (cid && next && next !== cid) {

      const { error: upErr } = await supabase

        .from("league_shop_listings")

        .update({ catalog_item_id: next })

        .eq("id", row.id);

      if (upErr) throw new Error(upErr.message);

      n += 1;

    }

  }

  return n;

}



function rewritePackItems(

  items: unknown,

  system: string,

  itemByName: Map<string, string>,

  idMap: Map<string, string>,

): { items: unknown; changed: boolean } {

  if (!Array.isArray(items)) return { items, changed: false };

  let changed = false;

  const next = items.map((raw) => {

    if (!raw || typeof raw !== "object") return raw;

    const it = { ...(raw as Record<string, unknown>) };

    const cid = typeof it.catalog_id === "string" ? it.catalog_id : null;

    const remapped = cid ? remapId(idMap, "rule_items", cid) : null;

    if (remapped && remapped !== cid) {

      it.catalog_id = remapped;

      changed = true;

    } else if (!cid && typeof it.name === "string") {

      const guess = itemByName.get(`${system}|${matchKey(it.name)}`);

      if (guess) {

        it.catalog_id = guess;

        changed = true;

      }

    }

    return it;

  });

  return { items: next, changed };

}



function remapIdList(ids: unknown, table: MappedRow["table"], idMap: Map<string, string>, extra: Map<string, string>) {

  if (!Array.isArray(ids)) return { ids, changed: false };

  let changed = false;

  const next = ids.map((id) => {

    if (typeof id !== "string") return id;

    const mapped = idMap.get(`${table}|${id}`) ?? extra.get(id) ?? extra.get(foldName(id)) ?? id;

    if (mapped !== id) changed = true;

    return mapped;

  });

  return { ids: next, changed };

}



async function remapPacksAndLeagues(

  supabase: SupabaseClient,

  idMap: Map<string, string>,

  incoming: MappedRow[],

) {

  const itemByName = new Map<string, string>();

  const classExtra = new Map<string, string>();

  const speciesExtra = new Map<string, string>();

  for (const row of incoming) {

    if (row.table === "rule_items") itemByName.set(`${row.system}|${matchKey(row.name)}`, row.id);

    if (row.table === "rule_classes") {

      classExtra.set(matchKey(row.name), row.id);

      classExtra.set(foldName(row.name), row.id);

      classExtra.set(row.id, row.id);

    }

    if (row.table === "rule_species") {

      speciesExtra.set(matchKey(row.name), row.id);

      speciesExtra.set(row.id, row.id);

    }

  }



  let n = 0;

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

  }



  const { data: leagues, error: lErr } = await supabase

    .from("leagues")

    .select("id, allowed_class_ids, allowed_species_ids");

  if (lErr) throw new Error(lErr.message);

  for (const row of leagues ?? []) {

    const classes = remapIdList(row.allowed_class_ids, "rule_classes", idMap, classExtra);

    const species = remapIdList(row.allowed_species_ids, "rule_species", idMap, speciesExtra);

    if (classes.changed || species.changed) {

      const { error: upErr } = await supabase

        .from("leagues")

        .update({ allowed_class_ids: classes.ids, allowed_species_ids: species.ids })

        .eq("id", row.id);

      if (upErr) throw new Error(upErr.message);

      n += 1;

    }

  }



  const { data: presets, error: pErr } = await supabase.from("league_presets").select("id, game_system, payload");

  if (pErr) throw new Error(pErr.message);

  for (const row of presets ?? []) {

    const payload = (row.payload ?? {}) as Record<string, unknown>;

    const classes = remapIdList(payload.allowed_class_ids, "rule_classes", idMap, classExtra);

    const species = remapIdList(payload.allowed_species_ids, "rule_species", idMap, speciesExtra);

    if (classes.changed || species.changed) {

      const { error: upErr } = await supabase

        .from("league_presets")

        .update({

          payload: { ...payload, allowed_class_ids: classes.ids, allowed_species_ids: species.ids },

        })

        .eq("id", row.id);

      if (upErr) throw new Error(upErr.message);

      n += 1;

    }

  }

  return n;

}



/** Reescribe featureIds de clases/especies al _id Foundry del rasgo emparejado. */

async function remapFeatureIds(supabase: SupabaseClient, incoming: MappedRow[]) {

  const features = incoming.filter((r) => r.table === "rule_features");

  const byName = new Map<string, string>();

  for (const f of features) byName.set(`${f.system}|${matchKey(f.name)}`, f.id);



  for (const table of ["rule_classes", "rule_species"] as const) {

    const { data, error } = await supabase.from(table).select("id, game_system, data");

    if (error) throw new Error(error.message);

    for (const row of data ?? []) {

      const dataObj = { ...((row.data ?? {}) as Record<string, unknown>) };

      const names: string[] = [];

      if (Array.isArray(dataObj.features)) names.push(...(dataObj.features as string[]));

      if (Array.isArray(dataObj.traits)) names.push(...(dataObj.traits as string[]));

      const ids = names

        .map((line) => {

          const title = String(line).split("|")[0] ?? line;

          return byName.get(`${row.game_system}|${matchKey(title)}`);

        })

        .filter((id): id is string => !!id);

      if (!ids.length) continue;

      dataObj.featureIds = ids;

      dataObj.legacyId = dataObj.legacyId;

      const { error: upErr } = await supabase.from(table).update({ data: dataObj }).eq("id", row.id);

      if (upErr) throw new Error(upErr.message);

    }

  }

}



async function deleteLegacy(supabase: SupabaseClient, idMap: Map<string, string>) {

  let n = 0;

  const byTable = new Map<string, string[]>();

  for (const [stamp, next] of idMap) {

    const [table, oldId] = stamp.split("|");

    if (!oldId || oldId === next) continue;

    const list = byTable.get(table) ?? [];

    list.push(oldId);

    byTable.set(table, list);

  }

  for (const [table, ids] of byTable) {

    for (const chunk of chunked(ids, 80)) {

      const { error } = await supabase.from(table).delete().in("id", chunk);

      if (error) throw new Error(error.message);

      n += chunk.length;

    }

  }

  return n;

}



/** Upsert Foundry + remapeo. Conserva filas admin sin pareja. */

export async function applyFoundryImport(supabase: SupabaseClient): Promise<FoundryImportReport> {

  const files = await fetchFoundryZip();

  const { rows, packs } = parsePlayablePacks(files);

  if (!rows.length) throw new Error("El zip no contiene packs jugables.");

  const existing = await loadCatalog(supabase);

  const pairs = buildPairs(existing, rows);

  const unmatchedHeroRefs = await unmatchedHeroes(supabase, existing, pairs.idMap, rows);



  const { urls, uploaded } = await uploadIcons(supabase, files, rows);

  const upserted = await upsertAll(supabase, rows, urls);



  // Guardar legacyId en las filas nuevas emparejadas.

  for (const [stamp, next] of pairs.idMap) {

    const [table, oldId] = stamp.split("|");

    if (!oldId || oldId === next) continue;

    const { data } = await supabase.from(table).select("data").eq("id", next).maybeSingle();

    const dataObj = { ...((data?.data ?? {}) as Record<string, unknown>), legacyId: oldId };

    await supabase.from(table).update({ data: dataObj }).eq("id", next);

  }



  const remappedInventory = await remapInventory(supabase, pairs.idMap, rows);

  const remappedSpells = await remapSpells(supabase, pairs.idMap, rows);

  const remappedShop = await remapShop(supabase, pairs.idMap);

  const remappedPacks = await remapPacksAndLeagues(supabase, pairs.idMap, rows);

  await remapFeatureIds(supabase, rows);

  const deletedLegacy = await deleteLegacy(supabase, pairs.idMap);



  invalidateRulesCache();

  return {

    packs,

    totals: totalsOf(rows),

    matched: pairs.matched,

    created: pairs.created,

    unmatchedCatalog: pairs.unmatchedCatalog,

    unmatchedHeroRefs,

    upserted,

    remappedInventory,

    remappedSpells,

    remappedShop,

    remappedPacks,

    deletedLegacy,

    iconsUploaded: uploaded,

    keptAdmin: pairs.unmatchedCatalog.length,

  };

}

