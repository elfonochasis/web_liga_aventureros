import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { previewFoundryImport } from "../lib/rules/foundry/import";

function loadEnv() {
  const raw = readFileSync(".env.local", "utf8");
  for (const line of raw.split(/\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"|"$/g, "");
  }
}

async function main() {
  loadEnv();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  const supabase = createClient(url, key, { auth: { persistSession: false } });
  const preview = await previewFoundryImport(supabase);
  console.log(
    JSON.stringify(
      {
        packs: preview.packs.length,
        totals: preview.totals,
        matched: preview.matched,
        created: preview.created,
        unmatchedCatalog: preview.unmatchedCatalog.length,
        unmatchedHeroRefs: preview.unmatchedHeroRefs,
      },
      null,
      2,
    ),
  );
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
