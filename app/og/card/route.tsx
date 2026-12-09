import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { attrMod } from "@/lib/rules";
import { absoluteUrl } from "@/lib/site";

export const runtime = "nodejs";

type CardTone = {
  eyebrow: string;
  title: string;
  subtitle: string;
  meta: string;
  portraitUrl: string | null;
  attrs: { label: string; score: number }[] | null;
  badges: string[];
};

function fmtMod(score: number): string {
  const m = attrMod(score);
  return m >= 0 ? `+${m}` : `${m}`;
}

function toAbsolutePortrait(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) return absoluteUrl(url);
  return null;
}

/** Tarjeta visual CRPG para boca a boca (héroe, compañía, liga…). */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "league";
  const id = searchParams.get("id");

  const card: CardTone = {
    eyebrow: "LA MARCA DEL ESTE · LIGA DE AVENTUREROS",
    title: "La Marca del Este",
    subtitle: "Liga de Aventureros",
    meta: "",
    portraitUrl: null,
    attrs: null,
    badges: [],
  };

  if (id) {
    const supabase = await createClient();
    if (type === "hero") {
      const { data } = await supabase
        .from("heroes")
        .select(
          "name, class, ancestry, level, ac, hp, hp_max, status, game_system, portrait_url, attr_str, attr_dex, attr_con, attr_int, attr_wis, attr_cha, groups(name)",
        )
        .eq("id", id)
        .maybeSingle();
      if (data) {
        const ancestry = data.ancestry as string | null;
        const klass = data.class as string | null;
        const system = String(data.game_system ?? "");
        const systemLabel = system.includes("cronic") ? "Crónicas" : "Aventuras";
        const g = data.groups as unknown as { name?: string } | null;
        card.title = data.name as string;
        card.subtitle = [ancestry, klass].filter(Boolean).join(" · ") || "Héroe";
        card.portraitUrl = toAbsolutePortrait(data.portrait_url as string | null);
        card.attrs = [
          { label: "FUE", score: Number(data.attr_str ?? 10) },
          { label: "DES", score: Number(data.attr_dex ?? 10) },
          { label: "CON", score: Number(data.attr_con ?? 10) },
          { label: "INT", score: Number(data.attr_int ?? 10) },
          { label: "SAB", score: Number(data.attr_wis ?? 10) },
          { label: "CAR", score: Number(data.attr_cha ?? 10) },
        ];
        card.badges = [
          systemLabel,
          `Nivel ${data.level as number}`,
          data.ac != null ? `CA ${data.ac}` : "",
          data.hp_max != null ? `PG ${data.hp}/${data.hp_max}` : "",
          g?.name ?? "",
          data.status === "caido" ? "Caído" : data.status === "retirado" ? "Retirado" : "",
        ].filter(Boolean);
        card.meta = card.badges.join(" · ");
        card.eyebrow = "HÉROE · LA MARCA DEL ESTE";
      }
    } else if (type === "group") {
      const { data } = await supabase.from("groups").select("name, motto, region, city").eq("id", id).maybeSingle();
      if (data) {
        card.title = data.name as string;
        card.subtitle = data.motto ? `«${data.motto}»` : "Compañía";
        card.meta = [data.city, data.region].filter(Boolean).join(" · ");
        card.eyebrow = "COMPAÑÍA · LA MARCA DEL ESTE";
      }
    } else if (type === "league") {
      const { data } = await supabase.from("leagues").select("name, tagline, status").eq("id", id).maybeSingle();
      if (data) {
        card.title = data.name as string;
        card.subtitle = (data.tagline as string | null) || "Convocatoria de liga";
        card.meta = String(data.status ?? "");
        card.eyebrow = "LIGA · LA MARCA DEL ESTE";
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
        card.title = adv?.title || "Gesta";
        card.subtitle = grp?.name || "Informe de misión";
        card.meta = "Muro de gestas";
        card.eyebrow = "GESTA · LA MARCA DEL ESTE";
      }
    } else if (type === "cronica") {
      const { data } = await supabase.from("chronicles").select("title, excerpt").eq("id", id).maybeSingle();
      if (data) {
        card.title = data.title as string;
        card.subtitle = ((data.excerpt as string | null) ?? "").slice(0, 120) || "Crónica de la Liga";
        card.eyebrow = "CRÓNICA · LA MARCA DEL ESTE";
      }
    }
  }

  const isHero = type === "hero" && !!id;

  return new ImageResponse(
    isHero ? (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          background: "linear-gradient(145deg, #241c16 0%, #0c0a08 48%, #1a100e 100%)",
          color: "#e4dcc8",
          fontFamily: "Georgia, serif",
          border: "14px solid #2a241d",
          boxSizing: "border-box",
          position: "relative",
        }}
      >
        {/* Marco interior dorado */}
        <div
          style={{
            position: "absolute",
            inset: 10,
            border: "2px solid #a8843f",
            opacity: 0.55,
            display: "flex",
          }}
        />
        <div
          style={{
            display: "flex",
            flexDirection: "row",
            width: "100%",
            height: "100%",
            padding: 40,
            gap: 36,
            position: "relative",
          }}
        >
          {/* Retrato */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: 340,
              flexShrink: 0,
              gap: 14,
            }}
          >
            <div
              style={{
                display: "flex",
                width: 340,
                height: 420,
                border: "4px solid #000",
                boxShadow: "6px 6px 0 rgba(0,0,0,0.55), inset 0 0 0 2px #a8843f",
                background: "#16130f",
                overflow: "hidden",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {card.portraitUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={card.portraitUrl}
                  alt=""
                  width={340}
                  height={420}
                  style={{ objectFit: "cover", width: "100%", height: "100%" }}
                />
              ) : (
                <div
                  style={{
                    display: "flex",
                    fontSize: 120,
                    color: "#a8843f",
                    fontWeight: 700,
                    lineHeight: 1,
                  }}
                >
                  {(card.title.trim().charAt(0) || "?").toUpperCase()}
                </div>
              )}
            </div>
            {card.badges.length > 0 ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                {card.badges.slice(0, 4).map((b) => (
                  <div
                    key={b}
                    style={{
                      display: "flex",
                      padding: "6px 10px",
                      fontSize: 18,
                      color: "#f0d48a",
                      background: "#0b0908",
                      border: "2px solid #3a3229",
                    }}
                  >
                    {b}
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          {/* Texto + atributos */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              justifyContent: "space-between",
              minWidth: 0,
              paddingTop: 8,
              paddingBottom: 4,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div style={{ display: "flex", fontSize: 20, color: "#c8a85c", letterSpacing: 2 }}>
                {card.eyebrow}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: card.title.length > 22 ? 48 : 58,
                  color: "#f0d48a",
                  lineHeight: 1.05,
                  fontWeight: 700,
                  maxWidth: 720,
                }}
              >
                {card.title}
              </div>
              <div style={{ display: "flex", fontSize: 28, color: "#c9bda6", maxWidth: 700 }}>
                {card.subtitle}
              </div>
              {card.badges.length > 4 ? (
                <div style={{ display: "flex", fontSize: 22, color: "#8e140e" }}>
                  {card.badges.slice(4).join(" · ")}
                </div>
              ) : null}
            </div>

            {card.attrs ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 10,
                  marginTop: 24,
                }}
              >
                {card.attrs.map((a) => (
                  <div
                    key={a.label}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      width: 96,
                      padding: "10px 6px",
                      background: "#0b0908",
                      border: "2px solid #000",
                      boxShadow: "inset 2px 2px 0 #3a3229, inset -2px -2px 0 #000",
                    }}
                  >
                    <div style={{ display: "flex", fontSize: 16, color: "#a8843f", letterSpacing: 1 }}>
                      {a.label}
                    </div>
                    <div style={{ display: "flex", fontSize: 32, color: "#f0d48a", fontWeight: 700, lineHeight: 1.1 }}>
                      {a.score}
                    </div>
                    <div style={{ display: "flex", fontSize: 18, color: "#c9bda6" }}>{fmtMod(a.score)}</div>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      </div>
    ) : (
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
          {card.eyebrow}
        </div>
        <div style={{ display: "flex", fontSize: 54, color: "#f0d48a", lineHeight: 1.05, maxWidth: 1040, fontWeight: 700 }}>
          {card.title}
        </div>
        <div style={{ display: "flex", fontSize: 28, marginTop: 18, color: "#c9bda6", maxWidth: 1000 }}>{card.subtitle}</div>
        {card.meta ? <div style={{ display: "flex", fontSize: 22, marginTop: 14, color: "#8e140e" }}>{card.meta}</div> : null}
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
    },
  );
}
