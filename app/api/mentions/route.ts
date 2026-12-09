import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { groupPublicPath, heroPublicPath } from "@/lib/slugs";

export type MentionItem = {
  id: string;
  label: string;
  href: string;
  kind: "hero" | "group" | "league";
};

/** Escapa % y _ para patrones ilike. */
function escapeIlike(q: string): string {
  return q.replace(/\\/g, "\\\\").replace(/%/g, "\\%").replace(/_/g, "\\_");
}

/** Autocompletado de @menciones: héroes, compañías y ligas. */
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim() ?? "";
  if (q.length < 1) return NextResponse.json({ items: [] satisfies MentionItem[] });

  const pattern = `%${escapeIlike(q)}%`;
  const supabase = await createClient();

  const [heroesRes, groupsRes, leaguesRes] = await Promise.all([
    supabase.from("heroes").select("id, name, slug").ilike("name", pattern).limit(8),
    supabase.from("groups").select("id, name, slug").ilike("name", pattern).limit(8),
    supabase
      .from("leagues")
      .select("id, name, slug")
      .or(`name.ilike.${pattern},slug.ilike.${pattern}`)
      .limit(8),
  ]);

  const items: MentionItem[] = [
    ...(heroesRes.data ?? []).map((h) => ({
      id: h.id,
      label: h.name,
      href: heroPublicPath(h.slug),
      kind: "hero" as const,
    })),
    ...(groupsRes.data ?? []).map((g) => ({
      id: g.id,
      label: g.name,
      href: groupPublicPath(g.slug),
      kind: "group" as const,
    })),
    ...(leaguesRes.data ?? []).map((l) => ({
      id: l.id,
      label: l.name,
      href: `/ligas/${l.slug}`,
      kind: "league" as const,
    })),
  ];

  return NextResponse.json(
    { items },
    { headers: { "Cache-Control": "private, max-age=0" } },
  );
}
