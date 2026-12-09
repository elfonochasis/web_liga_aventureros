import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Nombre de liga por slug (HUD chip). */
export async function GET(req: Request) {
  const slug = new URL(req.url).searchParams.get("slug")?.trim();
  if (!slug) return NextResponse.json({ error: "slug" }, { status: 400 });
  const supabase = await createClient();
  const { data } = await supabase.from("leagues").select("name, slug").eq("slug", slug).maybeSingle();
  if (!data) return NextResponse.json({ error: "not found" }, { status: 404 });
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=600" },
  });
}
