import { fetchFoundryZip } from "../lib/rules/foundry/zip";
import { parsePlayablePacks } from "../lib/rules/foundry/import";

async function main() {
  const files = await fetchFoundryZip();
  const { rows, packs } = parsePlayablePacks(files);
  const totals: Record<string, number> = {};
  for (const r of rows) totals[r.table] = (totals[r.table] ?? 0) + 1;
  const icons = rows.filter((r) => r.img).length;
  console.log(JSON.stringify({ files: files.size, packs: packs.length, rows: rows.length, totals, icons }, null, 2));
  if (!rows.length) throw new Error("no playable rows");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
