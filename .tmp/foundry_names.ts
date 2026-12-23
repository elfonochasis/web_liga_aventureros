import { fetchFoundryZip } from "../lib/rules/foundry/zip";
import { parsePlayablePacks } from "../lib/rules/foundry/import";

async function main() {
  const files = await fetchFoundryZip();
  const { rows } = parsePlayablePacks(files);
  const hits = rows.filter(
    (r) => /malla/i.test(r.name) || /detectar magia/i.test(r.name) || /luz permanente/i.test(r.name),
  );
  console.log(hits.map((h) => [h.table, h.system, h.name, h.id].join(" | ")).join("\n"));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
