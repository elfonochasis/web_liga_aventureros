/**
 * Regenera game_icon en rule_items según heurística actual.
 * Uso: npx tsx scripts/backfill-item-icons.ts > scripts/seed-chunks/backfill-icons.sql
 */
import { aventurasBundle } from "../lib/rules/aventuras";
import { cronicasBundle } from "../lib/rules/cronicas";
import { resolveCatalogIcon } from "../lib/rules/icons";
import type { CatalogItem, GameSystemId } from "../lib/rules/types";

function rows(system: GameSystemId, items: CatalogItem[]) {
  return items.map((i) => {
    const kind = i.kind === "custom" ? "gear" : i.kind;
    const gameIcon = resolveCatalogIcon({ kind, name: i.name, tags: i.tags });
    return { id: i.id, gameIcon };
  });
}

const pairs = [
  ...rows("aventuras", [
    ...aventurasBundle.catalogs.weapons,
    ...aventurasBundle.catalogs.armor,
    ...aventurasBundle.catalogs.gear,
    ...aventurasBundle.catalogs.magicItems,
  ]),
  ...rows("cronicas", [
    ...cronicasBundle.catalogs.weapons,
    ...cronicasBundle.catalogs.armor,
    ...cronicasBundle.catalogs.gear,
    ...cronicasBundle.catalogs.magicItems,
  ]),
];

const byIcon = new Map<string, string[]>();
for (const p of pairs) {
  const list = byIcon.get(p.gameIcon) ?? [];
  list.push(p.id);
  byIcon.set(p.gameIcon, list);
}

const stmts: string[] = [];
for (const [icon, ids] of byIcon) {
  const list = ids.map((id) => `'${id.replace(/'/g, "''")}'`).join(",");
  stmts.push(
    `update public.rule_items set game_icon = '${icon}', data = coalesce(data,'{}'::jsonb) || jsonb_build_object('gameIcon','${icon}') where id in (${list});`,
  );
}
stmts.push(
  `update public.rule_spells set game_icon = 'spell-book', data = coalesce(data,'{}'::jsonb) || jsonb_build_object('gameIcon','spell-book') where game_icon is null or btrim(game_icon)='';`,
);
console.log(stmts.join("\n"));
console.error(
  JSON.stringify(
    Object.fromEntries([...byIcon.entries()].map(([k, v]) => [k, v.length])),
    null,
    2,
  ),
);
