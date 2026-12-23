import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { heroToFoundryJson } from "@/lib/export/foundry-aventurero";
import { attachmentFilename } from "@/lib/security";
import type { Hero, HeroInventoryItem, HeroSpellRow } from "@/lib/types";
import { hydrateRules } from "@/lib/rules/db";

/** Descarga JSON Foundry formatoVersion 3. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: hero } = await supabase.from("heroes").select("*").eq("id", id).maybeSingle();
  if (!hero) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  await hydrateRules();

  const [{ data: inv }, { data: spells }, { data: owner }] = await Promise.all([
    supabase.from("hero_inventory").select("*").eq("hero_id", id),
    supabase.from("hero_spells").select("*").eq("hero_id", id),
    supabase.from("profiles").select("display_name").eq("id", (hero as Hero).owner_id).maybeSingle(),
  ]);

  const json = heroToFoundryJson({
    hero: hero as Hero,
    inventory: (inv ?? []) as HeroInventoryItem[],
    spells: (spells ?? []) as HeroSpellRow[],
    playerName: owner?.display_name,
  });

  return new NextResponse(JSON.stringify(json, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": attachmentFilename(`${(hero as Hero).name}-foundry`, "json"),
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
