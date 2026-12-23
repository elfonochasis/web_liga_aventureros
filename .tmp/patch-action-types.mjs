import { readFileSync, writeFileSync } from "node:fs";

const path = "app/jugador/actions.ts";
const raw = readFileSync(path, "utf8");
const crlf = raw.includes("\r\n");
let text = raw.replace(/\r\n/g, "\n");

text = text.replace(
  `    const catalogOf = (row) =>
      (row.catalog_id ? findItem(hero.game_system, row.catalog_id) : undefined) ??
      allItems(hero.game_system).find((c) => matchKey(c.name) === matchKey(row.name));
    const nextInv = [
      ...(carried ?? []),
      { id: "new", hero_id: heroId, catalog_id: catalogId, name: item.name, kind: item.kind, qty, equipped: false, notes: null, stats: {} },
    ];`,
  `    const catalogOf = (row: { catalog_id: string | null; name: string }) =>
      (row.catalog_id ? findItem(hero.game_system, row.catalog_id) : undefined) ??
      allItems(hero.game_system).find((c) => matchKey(c.name) === matchKey(row.name));
    const nextInv = [
      ...((carried ?? []) as import("@/lib/types").HeroInventoryItem[]),
      { id: "new", hero_id: heroId, catalog_id: catalogId, name: item.name, kind: item.kind, qty, equipped: false, notes: null, stats: {} },
    ];`,
);

text = text.replace(
  `  const catalogOf = (row) =>
    (row.catalog_id ? findItem(hero?.game_system, row.catalog_id) : undefined) ??
    allItems(hero?.game_system).find((c) => matchKey(c.name) === matchKey(row.name));`,
  `  const catalogOf = (row: { catalog_id: string | null; name: string }) =>
    (row.catalog_id ? findItem(hero?.game_system, row.catalog_id) : undefined) ??
    allItems(hero?.game_system).find((c) => matchKey(c.name) === matchKey(row.name));`,
);

text = text.replace(
  `  const rows = inventory ?? [];`,
  `  const rows = (inventory ?? []) as import("@/lib/types").HeroInventoryItem[];`,
);

if (!text.includes("row: { catalog_id: string | null; name: string }")) throw new Error("type patch failed");
writeFileSync(path, crlf ? text.replace(/\n/g, "\r\n") : text);
console.log("typed actions");
