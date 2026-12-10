/**
 * Genera JSON de seed rule_* para upsert vía SQL/MCP.
 * Uso: npx tsx scripts/dump-rules-seed.ts [outDir]
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { buildRulesCatalog, type RulesSeedCatalog } from "../lib/rules/sync";
import type { GameSystemId } from "../lib/rules";

const outDir = resolve(process.cwd(), process.argv[2] || ".tmp/rules-seed");
mkdirSync(outDir, { recursive: true });

const systems: GameSystemId[] = ["aventuras", "cronicas"];
const summary: Record<string, number> = {};

for (const sys of systems) {
  const catalog: RulesSeedCatalog = buildRulesCatalog(sys);
  for (const key of ["classes", "species", "features", "items", "spells"] as const) {
    const rows = catalog[key];
    const file = resolve(outDir, `${sys}-${key}.json`);
    writeFileSync(file, JSON.stringify(rows));
    summary[`${sys}.${key}`] = rows.length;
  }
}

writeFileSync(resolve(outDir, "summary.json"), JSON.stringify(summary, null, 2));
console.log(JSON.stringify({ outDir, summary }, null, 2));
