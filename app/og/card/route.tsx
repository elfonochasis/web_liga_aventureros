import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** Tarjeta visual CRPG para boca a boca (héroe, compañía, liga…). */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "league";
  const id = searchParams.get("id");

  let title = "La Marca del Este";
  let subtitle = "Liga de Aventureros";
  let meta = "";

  if (id) {
    const supabase = await createClient();
    if (type === "hero") {
      const { data } = await supabase
        .from("heroes")
        .select("name, class, ancestry, level, ac, hp, hp_max, status, game_system, groups(name)")
        .eq("id", id)
        .maybeSingle();
      if (data) {
        title = data.name as string;
        const ancestry = data.ancestry as string | null;
        const klass = data.class as string | null;
        const system = String(data.game_system ?? "");
        const systemLabel = system.includes("cronic") ? "Crónicas" : "Aventuras";
        subtitle = [ancestry, klass].filter(Boolean).join(" · ") || "Héroe";
        const g = data.groups as unknown as { name?: string } | null;
        const combat = [
          data.ac != null ? `CA ${data.ac}` : null,
          data.hp_max != null ? `PG ${data.hp}/${data.hp_max}` : null,
        ]
          .filter(Boolean)
          .join(" · ");
        meta = [
          systemLabel,
          `Nivel ${data.level as number}`,
          combat || null,
          g?.name ?? null,
          data.status === "caido" ? "Caído" : data.status === "retirado" ? "Retirado" : null,
        ]
          .filter(Boolean)
          .join(" · ");
      }
    } else if (type === "group") {
      const { data } = await supabase.from("groups").select("name, motto, region, city").eq("id", id).maybeSingle();
      if (data) {
        title = data.name as string;
        subtitle = data.motto ? `«${data.motto}»` : "Compañía";
        meta = [data.city, data.region].filter(Boolean).join(" · ");
      }
    } else if (type === "league") {
      const { data } = await supabase.from("leagues").select("name, tagline, status").eq("id", id).maybeSingle();
      if (data) {
        title = data.name as string;
        subtitle = (data.tagline as string | null) || "Convocatoria de liga";
        meta = String(data.status ?? "");
      }
    } else if (type === "gesta") {
      const { data } = await supabase
        .from("mission_reports")
        .select("id, adventures(title), groups(name)")
        .eq("id", id)
        .maybeSingle();
      if (data) {
        const adv = data.adventures as unknown as { title?: string } | null;
        const grp = data.groups as unknown as { name?: string } | null;
        title = adv?.title || "Gesta";
        subtitle = grp?.name || "Informe de misión";
        meta = "Muro de gestas";
      }
    } else if (type === "cronica") {
      const { data } = await supabase.from("chronicles").select("title, excerpt").eq("id", id).maybeSingle();
      if (data) {
        title = data.title as string;
        subtitle = ((data.excerpt as string | null) ?? "").slice(0, 120) || "Crónica de la Liga";
      }
    }
  }

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: 56,
          background: "linear-gradient(165deg, #1a1410 0%, #0b0908 55%, #120e0c 100%)",
          color: "#e4dcc8",
          fontFamily: "Georgia, serif",
          border: "16px solid #2a241d",
        }}
      >
        <div style={{ display: "flex", fontSize: 22, color: "#c8a85c", marginBottom: 12, letterSpacing: 2 }}>
          LA MARCA DEL ESTE · LIGA DE AVENTUREROS
        </div>
        <div style={{ display: "flex", fontSize: 54, color: "#f0d48a", lineHeight: 1.05, maxWidth: 1040, fontWeight: 700 }}>
          {title}
        </div>
        <div style={{ display: "flex", fontSize: 28, marginTop: 18, color: "#c9bda6", maxWidth: 1000 }}>{subtitle}</div>
        {meta ? <div style={{ display: "flex", fontSize: 22, marginTop: 14, color: "#8e140e" }}>{meta}</div> : null}
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
    },
  );
}
