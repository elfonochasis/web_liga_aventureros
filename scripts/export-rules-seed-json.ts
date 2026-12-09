/**
 * Exporta filas seed (con game_icon) a JSON para importar vía SQL/MCP.
 * Uso: npx tsx scripts/export-rules-seed-json.ts > /tmp/rules-seed.json
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { aventurasBundle } from "../lib/rules/aventuras";
import { cronicasBundle } from "../lib/rules/cronicas";
import type { CatalogItem, ClassDef, FeatureDef, GameSystemId, Spell, SpeciesDef } from "../lib/rules/types";
import { resolveCatalogIcon } from "../lib/rules/icons";
import { inferProficiencyModes } from "../lib/rules/proficiency";
import { defaultXpTableFor } from "../lib/rules/xp";

function slugPart(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
}

function prepareClass(c: ClassDef): ClassDef {
  const withProf = inferProficiencyModes(c);
  const xpTable = withProf.xpTable?.length ? withProf.xpTable : defaultXpTableFor(withProf);
  const featureIds =
    withProf.featureIds?.length
      ? withProf.featureIds
      : (withProf.features ?? []).map((f, i) => `${withProf.id}-feat-${i + 1}-${slugPart(f)}`);
  return { ...withProf, xpTable, featureIds };
}

function featuresFromClass(c: ClassDef): FeatureDef[] {
  return (c.features ?? []).map((text, i) => ({
    id: c.featureIds?.[i] ?? `${c.id}-feat-${i + 1}-${slugPart(text)}`,
    name: text.slice(0, 80),
    description: text,
    source: "class" as const,
  }));
}

function featuresFromSpecies(s: SpeciesDef): FeatureDef[] {
  const texts = [...(s.traits ?? []), ...(s.skillNotes ?? [])];
  return texts.map((text, i) => ({
    id: s.featureIds?.[i] ?? `${s.id}-trait-${i + 1}-${slugPart(text)}`,
    name: text.slice(0, 80),
    description: text,
    source: "species" as const,
  }));
}

function itemRows(system: GameSystemId, items: CatalogItem[]) {
  return items.map((i) => {
    const kind = i.kind === "custom" ? "gear" : i.kind;
    const gameIcon = resolveCatalogIcon({ gameIcon: i.gameIcon, kind, name: i.name, tags: i.tags });
    const data = { ...i, kind, gameIcon };
    return {
      id: i.id,
      game_system: system,
      kind,
      name: i.name,
      cost: i.costGold ?? null,
      damage: i.damage ?? null,
      ac: null,
      ac_bonus: i.acBonus ?? null,
      ac_ame: i.acAme ?? null,
      ve: i.encumbrance ?? null,
      tags: i.tags ?? [],
      description: i.notes ?? null,
      game_icon: gameIcon,
      data,
      active: true,
    };
  });
}

function spellRows(system: GameSystemId, spells: Spell[]) {
  return spells.map((s) => {
    const gameIcon = resolveCatalogIcon({ gameIcon: s.gameIcon, spell: true });
    return {
      id: s.id,
      game_system: system,
      name: s.name,
      level: s.level,
      lists: s.lists ?? [],
      range: s.range ?? null,
      duration: s.duration ?? null,
      description: s.description ?? null,
      game_icon: gameIcon,
      data: { ...s, gameIcon },
      active: true,
    };
  });
}

const bundles = { aventuras: aventurasBundle, cronicas: cronicasBundle } as const;
const out = {
  classes: [] as Record<string, unknown>[],
  species: [] as Record<string, unknown>[],
  features: [] as Record<string, unknown>[],
  items: [] as Record<string, unknown>[],
  spells: [] as Record<string, unknown>[],
};

for (const sys of ["aventuras", "cronicas"] as const) {
  const b = bundles[sys];
  const prepared = b.classes.map(prepareClass);
  const featureMap = new Map<string, FeatureDef>();
  for (const c of prepared) for (const f of featuresFromClass(c)) featureMap.set(f.id, f);
  for (const s of b.species) for (const f of featuresFromSpecies(s)) featureMap.set(f.id, f);

  out.classes.push(
    ...prepared.map((c) => {
      const id = c.id.startsWith(`${sys}-`) ? c.id : `${sys}-${c.id}`;
      return { id, game_system: sys, name: c.name, data: { ...c, id: c.id }, active: true };
    }),
  );
  out.species.push(
    ...b.species.map((s) => {
      const texts = [...(s.traits ?? []), ...(s.skillNotes ?? [])];
      const featureIds = texts.map((t, i) => s.featureIds?.[i] ?? `${s.id}-trait-${i + 1}-${slugPart(t)}`);
      const id = s.id.startsWith(`${sys}-`) ? s.id : `${sys}-${s.id}`;
      return { id, game_system: sys, name: s.name, data: { ...s, featureIds }, active: true };
    }),
  );
  out.features.push(
    ...[...featureMap.values()].map((f) => {
      const id = f.id.startsWith(`${sys}-`) ? f.id : `${sys}-${f.id}`;
      return {
        id,
        game_system: sys,
        name: f.name,
        description: f.description ?? null,
        source: f.source,
        data: f,
        active: true,
      };
    }),
  );
  out.items.push(
    ...itemRows(sys, b.catalogs.weapons),
    ...itemRows(sys, b.catalogs.armor),
    ...itemRows(sys, b.catalogs.gear),
    ...itemRows(sys, b.catalogs.magicItems),
  );
  out.spells.push(...spellRows(sys, b.catalogs.spells));
}

const dest = resolve(process.cwd(), "scripts/.rules-seed.json");
writeFileSync(dest, JSON.stringify(out));
console.log(
  JSON.stringify({
    dest,
    counts: {
      classes: out.classes.length,
      species: out.species.length,
      features: out.features.length,
      items: out.items.length,
      spells: out.spells.length,
    },
  }),
);
