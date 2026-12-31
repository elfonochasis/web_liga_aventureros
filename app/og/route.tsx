import { ImageResponse } from "next/og";

/** Imagen OG genérica (marca + título). */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const title = searchParams.get("title")?.slice(0, 120) || "La Marca del Este";
  const subtitle = searchParams.get("subtitle")?.slice(0, 160) || "Liga de Aventureros";

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 64,
          background: "#f4ecd9",
          color: "#2b1e14",
          fontFamily: "serif",
        }}
      >
        <div style={{ fontSize: 28, color: "#7c5a1c", marginBottom: 16 }}>La Marca del Este</div>
        <div style={{ fontSize: 56, color: "#2b1e14", lineHeight: 1.1, maxWidth: 1000 }}>{title}</div>
        <div style={{ fontSize: 28, marginTop: 24, color: "#5a4936" }}>{subtitle}</div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      },
    },
  );
}
