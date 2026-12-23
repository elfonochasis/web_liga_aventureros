import { fetchFoundryZip } from "../lib/rules/foundry/zip";
import { parsePlayablePacks } from "../lib/rules/foundry/import";

function bad(n: unknown): boolean {
  return typeof n === "number" && Number.isFinite(n) && !Number.isInteger(n);
}

async function main() {
  const files = await fetchFoundryZip();
  const { rows } = parsePlayablePacks(files);
  for (const row of rows) {
    const item = row.item;
    if (item) {
      const fields: Record<string, unknown> = {
        costGold: item.costGold,
        acAme: item.acAme,
        acAmeAlt: item.acAmeAlt,
        acBonus: item.acBonus,
        maxDex: item.maxDex,
        checkPenalty: item.checkPenalty,
        encumbrance: item.encumbrance,
        weightKg: item.weightKg,
      };
      for (const [k, v] of Object.entries(fields)) {
        if (bad(v) && k !== "encumbrance" && k !== "weightKg") {
          console.log(row.system, row.name, k, v);
        }
      }
    }
    if (row.spell && bad(row.spell.level)) console.log("spell", row.spell.name, row.spell.level);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
