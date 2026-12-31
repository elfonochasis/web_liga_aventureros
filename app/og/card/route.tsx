import { ImageResponse } from "next/og";
import { createClient } from "@/lib/supabase/server";
import { absoluteUrl } from "@/lib/site";
import { attrModFor, resolveGameSystem, type GameSystemId } from "@/lib/rules";

export const runtime = "nodejs";

type LeagueStatBlock = {
  missions: number;
  enemies: number;
  gold: number;
  points: number;
};

type RosterFace = { name: string; portraitUrl: string | null };

type HeroAttrCell = { label: string; score: number; mod: string };

type HeroCombatBlock = {
  hp: number;
  hpMax: number;
  ac: number | null;
  gold: number;
  alignment: string | null;
  attrs: HeroAttrCell[];
};

type CardPayload = {
  eyebrow: string;
  title: string;
  subtitle: string;
  meta: string;
  portraitUrl: string | null;
  emblemUrl: string | null;
  companyName: string | null;
  xp: number | null;
  level: number | null;
  systemLabel: string | null;
  leagueStats: LeagueStatBlock | null;
  roster: RosterFace[] | null;
  aggregatePoints: number | null;
  badges: string[];
  combat: HeroCombatBlock | null;
};

function fmtMod(n: number): string {
  return n >= 0 ? `+${n}` : String(n);
}

function buildHeroAttrs(
  system: GameSystemId,
  row: {
    attr_str: number | null;
    attr_dex: number | null;
    attr_con: number | null;
    attr_int: number | null;
    attr_wis: number | null;
    attr_cha: number | null;
  },
): HeroAttrCell[] {
  const pairs: [string, number][] = [
    ["FUE", Number(row.attr_str ?? 10)],
    ["DES", Number(row.attr_dex ?? 10)],
    ["CON", Number(row.attr_con ?? 10)],
    ["INT", Number(row.attr_int ?? 10)],
    ["SAB", Number(row.attr_wis ?? 10)],
    ["CAR", Number(row.attr_cha ?? 10)],
  ];
  return pairs.map(([label, score]) => ({
    label,
    score,
    mod: fmtMod(attrModFor(system, score)),
  }));
}

function fmtNum(n: number): string {
  if (!Number.isFinite(n)) return "0";
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 10_000) return `${Math.round(n / 1000)}k`;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

function heroInitial(name: string): string {
  const t = name.trim();
  if (!t) return "?";
  const parts = t.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  return t.charAt(0).toUpperCase();
}

function toAbsoluteAsset(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  if (url.startsWith("/")) return absoluteUrl(url);
  return null;
}

function systemLabel(raw: string | null | undefined): string {
  const system = String(raw ?? "");
  return system.includes("cronic") ? "Crónicas" : "Aventuras";
}

function sumLeagueStats(
  rows: {
    missions: number | string | null;
    enemies_defeated: number | string | null;
    treasure_gold: number | string | null;
    points: number | string | null;
  }[],
): LeagueStatBlock {
  return rows.reduce(
    (acc, r) => ({
      missions: acc.missions + Number(r.missions ?? 0),
      enemies: acc.enemies + Number(r.enemies_defeated ?? 0),
      gold: acc.gold + Number(r.treasure_gold ?? 0),
      points: acc.points + Number(r.points ?? 0),
    }),
    { missions: 0, enemies: 0, gold: 0, points: 0 },
  );
}

async function resolveLeagueId(
  supabase: Awaited<ReturnType<typeof createClient>>,
  leagueParam: string | null,
): Promise<string | null> {
  if (!leagueParam?.trim()) return null;
  const raw = leagueParam.trim();
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(raw)) return raw;
  const { data } = await supabase.from("leagues").select("id").eq("slug", raw).maybeSingle();
  return (data?.id as string | undefined) ?? null;
}

/** Tarjeta visual CRPG para boca a boca (héroe, compañía, liga…). */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const type = searchParams.get("type") || "league";
  const id = searchParams.get("id");
  const leagueParam = searchParams.get("league");
  const titleQuery = searchParams.get("title");

  const card: CardPayload = {
    eyebrow: "LA MARCA DEL ESTE · LIGA DE AVENTUREROS",
    title: "La Marca del Este",
    subtitle: "Liga de Aventureros",
    meta: "",
    portraitUrl: null,
    emblemUrl: null,
    companyName: null,
    xp: null,
    level: null,
    systemLabel: null,
    leagueStats: null,
    roster: null,
    aggregatePoints: null,
    badges: [],
    combat: null,
  };

  const supabase = id || type === "recruit" ? await createClient() : null;
  const leagueId = supabase ? await resolveLeagueId(supabase, leagueParam) : null;

  if (id && supabase) {
    if (type === "hero") {
      const { data } = await supabase
        .from("heroes")
        .select(
          "name, class, ancestry, level, status, game_system, portrait_url, xp, gold, alignment, hp, hp_max, ac, attr_str, attr_dex, attr_con, attr_int, attr_wis, attr_cha, groups(name)",
        )
        .eq("id", id)
        .maybeSingle();
      if (data) {
        const ancestry = data.ancestry as string | null;
        const klass = data.class as string | null;
        const gameSystem = resolveGameSystem(data.game_system as string | null);
        const sys = systemLabel(data.game_system as string | null);
        const g = data.groups as unknown as { name?: string } | null;
        card.title = data.name as string;
        card.subtitle = [klass, ancestry].filter(Boolean).join(" · ") || "Héroe";
        card.portraitUrl = toAbsoluteAsset(data.portrait_url as string | null);
        card.companyName = g?.name ?? null;
        card.xp = Number(data.xp ?? 0);
        card.level = Number(data.level ?? 0);
        card.systemLabel = sys;
        card.combat = {
          hp: Number(data.hp ?? 0),
          hpMax: Number(data.hp_max ?? 0),
          ac: data.ac == null ? null : Number(data.ac),
          gold: Number(data.gold ?? 0),
          alignment: (data.alignment as string | null) ?? null,
          attrs: buildHeroAttrs(gameSystem, data),
        };
        card.badges = [
          sys,
          card.level ? `Nivel ${card.level}` : "",
          data.status === "caido" ? "Caído" : data.status === "retirado" ? "Retirado" : "",
        ].filter(Boolean);
        card.eyebrow = "HÉROE · LA MARCA DEL ESTE";

        let statsQ = supabase.from("hero_league_stats").select("missions, enemies_defeated, treasure_gold, points").eq("hero_id", id);
        if (leagueId) statsQ = statsQ.eq("league_id", leagueId);
        const { data: statRows } = await statsQ;
        if (statRows?.length) {
          card.leagueStats = sumLeagueStats(statRows);
          card.meta = leagueId ? "Estadísticas en liga" : "Estadísticas acumuladas";
        }
      }
    } else if (type === "group") {
      const { data } = await supabase.from("groups").select("name, motto, region, city, emblem_url").eq("id", id).maybeSingle();
      if (data) {
        card.title = data.name as string;
        card.subtitle = data.motto ? `«${data.motto}»` : "Compañía de aventureros";
        card.meta = [data.city, data.region].filter(Boolean).join(" · ");
        card.emblemUrl = toAbsoluteAsset(data.emblem_url as string | null);
        card.eyebrow = "COMPAÑÍA · LA MARCA DEL ESTE";

        const { data: faces } = await supabase
          .from("heroes")
          .select("name, portrait_url")
          .eq("group_id", id)
          .order("status")
          .order("level", { ascending: false })
          .limit(8);
        card.roster = (faces ?? []).map((h) => ({
          name: h.name as string,
          portraitUrl: toAbsoluteAsset(h.portrait_url as string | null),
        }));

        let gStatsQ = supabase.from("group_league_stats").select("points, missions, enemies_defeated, treasure_gold").eq("group_id", id);
        if (leagueId) gStatsQ = gStatsQ.eq("league_id", leagueId);
        const { data: gStatRows } = await gStatsQ;
        if (gStatRows?.length) {
          const summed = sumLeagueStats(gStatRows);
          card.leagueStats = summed;
          card.aggregatePoints = summed.points;
        }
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
        card.meta = "Actividad de la Liga";
        card.eyebrow = "GESTA · LA MARCA DEL ESTE";
      }
    } else if (type === "cronica") {
      const { data } = await supabase.from("chronicles").select("title, excerpt").eq("id", id).maybeSingle();
      if (data) {
        card.title = data.title as string;
        card.subtitle = ((data.excerpt as string | null) ?? "").slice(0, 120) || "Crónica de la Liga";
        card.eyebrow = "CRÓNICA · LA MARCA DEL ESTE";
      }
    } else if (type === "recruit") {
      const { data } = await supabase.from("recruitment_posts").select("title, modality, region, city").eq("id", id).maybeSingle();
      if (data) {
        card.title = data.title as string;
        card.subtitle = "Compañías que buscan jugadores";
        card.meta = [data.modality, data.city, data.region].filter(Boolean).join(" · ");
        card.eyebrow = "RECLUTAMIENTO · LA MARCA DEL ESTE";
      }
    }
  } else if (type === "recruit" && titleQuery) {
    card.title = titleQuery.slice(0, 120);
    card.subtitle = "Compañías que buscan jugadores";
    card.eyebrow = "RECLUTAMIENTO · LA MARCA DEL ESTE";
  }

  const isHero = type === "hero" && !!id;
  const isGroup = type === "group" && !!id;

  const frameBg = "linear-gradient(145deg, #fbf6ea 0%, #f4ecd9 48%, #efe4cb 100%)";
  const gold = "#2b1e14";
  const goldDim = "#7c5a1c";
  const parchment = "#2b1e14";
  const muted = "#5a4936";
  const blood = "#9b2c1c";

  return new ImageResponse(
    isHero ? (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          background: frameBg,
          color: parchment,
          fontFamily: "Georgia, serif",
          border: "14px solid #d6c49f",
          boxSizing: "border-box",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 10,
            border: "2px solid #9b2c1c",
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
            padding: 36,
            gap: 32,
            position: "relative",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", width: 280, flexShrink: 0, gap: 10 }}>
            <div
              style={{
                display: "flex",
                width: 280,
                height: 340,
                border: "4px solid #a88f63",
                boxShadow: "6px 6px 0 rgba(43,30,20,0.12), inset 0 0 0 2px #9b2c1c",
                background: "#fbf6ea",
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
                  width={280}
                  height={340}
                  style={{ objectFit: "cover", width: "100%", height: "100%" }}
                />
              ) : (
                <div style={{ display: "flex", fontSize: 96, color: "#9b2c1c", fontWeight: 700, lineHeight: 1 }}>
                  {heroInitial(card.title)}
                </div>
              )}
            </div>
            {card.combat ? (
              <div style={{ display: "flex", flexDirection: "row", gap: 8 }}>
                {[
                  { label: "PG", value: `${card.combat.hp}/${card.combat.hpMax}` },
                  { label: "CA", value: card.combat.ac != null ? String(card.combat.ac) : "—" },
                  { label: "Oro", value: `${fmtNum(card.combat.gold)}` },
                ].map((chip) => (
                  <div
                    key={chip.label}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      flex: 1,
                      padding: "8px 6px",
                      background: "#f4ecd9",
                      border: "2px solid #a88f63",
                      boxShadow: "inset 1px 1px 0 #a88f63",
                    }}
                  >
                    <div style={{ display: "flex", fontSize: 13, color: goldDim, letterSpacing: 1 }}>{chip.label}</div>
                    <div style={{ display: "flex", fontSize: 22, color: gold, fontWeight: 700, lineHeight: 1.1 }}>{chip.value}</div>
                  </div>
                ))}
              </div>
            ) : null}
            {card.badges.length > 0 ? (
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {card.badges.map((b) => (
                  <div
                    key={b}
                    style={{
                      display: "flex",
                      padding: "4px 8px",
                      fontSize: 15,
                      color: gold,
                      background: "#f4ecd9",
                      border: "2px solid #a88f63",
                    }}
                  >
                    {b}
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              justifyContent: "space-between",
              minWidth: 0,
              paddingTop: 2,
              paddingBottom: 2,
              gap: 14,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ display: "flex", fontSize: 16, color: goldDim, letterSpacing: 2 }}>
                {card.eyebrow}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: card.title.length > 24 ? 40 : 50,
                  color: gold,
                  lineHeight: 1.05,
                  fontWeight: 700,
                  maxWidth: 780,
                }}
              >
                {card.title}
              </div>
              <div style={{ display: "flex", fontSize: 24, color: muted, maxWidth: 760 }}>
                {card.subtitle}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: 20, color: parchment }}>
                {card.level != null && card.level > 0 ? (
                  <span style={{ display: "flex" }}>
                    Nivel {card.level}
                    {card.xp != null ? ` · ${fmtNum(card.xp)} PX` : ""}
                  </span>
                ) : card.xp != null ? (
                  <span style={{ display: "flex" }}>{fmtNum(card.xp)} PX</span>
                ) : null}
                {card.combat?.alignment ? (
                  <span style={{ display: "flex", color: goldDim }}>{card.combat.alignment}</span>
                ) : null}
              </div>
              {card.companyName ? (
                <div style={{ display: "flex", fontSize: 20, color: goldDim }}>
                  Compañía: <span style={{ display: "flex", marginLeft: 8, color: parchment }}>{card.companyName}</span>
                </div>
              ) : null}
            </div>

            {card.combat?.attrs?.length ? (
              <div style={{ display: "flex", flexDirection: "row", gap: 8 }}>
                {card.combat.attrs.map((a) => (
                  <div
                    key={a.label}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      flex: 1,
                      minWidth: 0,
                      padding: "10px 4px",
                      background: "#f4ecd9",
                      border: "2px solid #a88f63",
                      boxShadow: "inset 2px 2px 0 #a88f63, inset -2px -2px 0 #a88f63",
                    }}
                  >
                    <div style={{ display: "flex", fontSize: 14, color: goldDim, letterSpacing: 1 }}>{a.label}</div>
                    <div style={{ display: "flex", fontSize: 28, color: gold, fontWeight: 700, lineHeight: 1.05 }}>{a.score}</div>
                    <div style={{ display: "flex", fontSize: 16, color: parchment }}>{a.mod}</div>
                  </div>
                ))}
              </div>
            ) : null}

            {card.leagueStats ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  flexWrap: "wrap",
                  gap: 10,
                }}
              >
                {[
                  { label: "Misiones", value: fmtNum(card.leagueStats.missions) },
                  { label: "Enemigos", value: fmtNum(card.leagueStats.enemies) },
                  { label: "Botín", value: fmtNum(card.leagueStats.gold) },
                  { label: "Puntos", value: fmtNum(card.leagueStats.points) },
                ].map((s) => (
                  <div
                    key={s.label}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      minWidth: 110,
                      padding: "10px 14px",
                      background: "#f4ecd9",
                      border: "2px solid #a88f63",
                      boxShadow: "inset 2px 2px 0 #a88f63, inset -2px -2px 0 #a88f63",
                    }}
                  >
                    <div style={{ display: "flex", fontSize: 13, color: "#9b2c1c", letterSpacing: 1 }}>{s.label}</div>
                    <div style={{ display: "flex", fontSize: 28, color: gold, fontWeight: 700, lineHeight: 1.1 }}>{s.value}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ display: "flex", fontSize: 18, color: muted }}>
                {card.meta || `Sin gestas validadas en liga${leagueId ? " seleccionada" : ""} aún.`}
              </div>
            )}
          </div>
        </div>
      </div>
    ) : isGroup ? (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          background: frameBg,
          color: parchment,
          fontFamily: "Georgia, serif",
          border: "14px solid #d6c49f",
          boxSizing: "border-box",
          padding: 36,
          gap: 20,
        }}
      >
        <div style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: 24 }}>
          <div
            style={{
              display: "flex",
              width: 112,
              height: 112,
              flexShrink: 0,
              border: "3px solid #a88f63",
              boxShadow: "4px 4px 0 rgba(43,30,20,0.12), inset 0 0 0 2px #9b2c1c",
              background: "#fbf6ea",
              alignItems: "center",
              justifyContent: "center",
              overflow: "hidden",
            }}
          >
            {card.emblemUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={card.emblemUrl} alt="" width={112} height={112} style={{ objectFit: "cover", width: "100%", height: "100%" }} />
            ) : (
              <div style={{ display: "flex", fontSize: 48, color: "#9b2c1c", fontWeight: 700 }}>{heroInitial(card.title)}</div>
            )}
          </div>
          <div style={{ display: "flex", flexDirection: "column", flex: 1, minWidth: 0, gap: 8 }}>
            <div style={{ display: "flex", fontSize: 17, color: goldDim, letterSpacing: 2 }}>{card.eyebrow}</div>
            <div
              style={{
                display: "flex",
                fontSize: card.title.length > 28 ? 40 : 50,
                color: gold,
                fontWeight: 700,
                lineHeight: 1.05,
              }}
            >
              {card.title}
            </div>
            <div style={{ display: "flex", fontSize: 24, color: muted }}>{card.subtitle}</div>
            {card.meta ? <div style={{ display: "flex", fontSize: 18, color: blood }}>{card.meta}</div> : null}
          </div>
          {card.aggregatePoints != null ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                padding: "14px 20px",
                background: "#f4ecd9",
                border: "2px solid #9b2c1c",
                flexShrink: 0,
              }}
            >
              <div style={{ display: "flex", fontSize: 14, color: goldDim, letterSpacing: 1 }}>PUNTOS</div>
              <div style={{ display: "flex", fontSize: 36, color: gold, fontWeight: 700 }}>{fmtNum(card.aggregatePoints)}</div>
            </div>
          ) : null}
        </div>

        <div style={{ display: "flex", flex: 1, flexDirection: "column", justifyContent: "center", gap: 12 }}>
          <div style={{ display: "flex", fontSize: 18, color: goldDim, letterSpacing: 1 }}>ROSTRO DE LA COMPAÑÍA</div>
          {card.roster && card.roster.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "row", flexWrap: "wrap", gap: 14 }}>
              {card.roster.map((face, i) => (
                <div
                  key={`${face.name}-${i}`}
                  style={{
                    display: "flex",
                    width: 118,
                    height: 118,
                    border: "2px solid #a88f63",
                    boxShadow: "3px 3px 0 rgba(43,30,20,0.12), inset 0 0 0 1px #9b2c1c",
                    background: "#fbf6ea",
                    overflow: "hidden",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {face.portraitUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={face.portraitUrl}
                      alt=""
                      width={118}
                      height={118}
                      style={{ objectFit: "cover", width: "100%", height: "100%" }}
                    />
                  ) : (
                    <div style={{ display: "flex", fontSize: 36, color: "#9b2c1c", fontWeight: 700 }}>{heroInitial(face.name)}</div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: "flex", fontSize: 22, color: muted }}>Aún no hay héroes en el registro.</div>
          )}
        </div>

        {card.leagueStats ? (
          <div style={{ display: "flex", fontSize: 20, color: muted }}>
            {fmtNum(card.leagueStats.missions)} misiones · {fmtNum(card.leagueStats.enemies)} enemigos · {fmtNum(card.leagueStats.gold)} oro
          </div>
        ) : null}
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
          background: "linear-gradient(165deg, #1a1410 0%, #f4ecd9 55%, #120e0c 100%)",
          color: parchment,
          fontFamily: "Georgia, serif",
          border: "16px solid #d6c49f",
        }}
      >
        <div style={{ display: "flex", fontSize: 22, color: goldDim, marginBottom: 12, letterSpacing: 2 }}>{card.eyebrow}</div>
        <div style={{ display: "flex", fontSize: 54, color: gold, lineHeight: 1.05, maxWidth: 1040, fontWeight: 700 }}>
          {card.title}
        </div>
        <div style={{ display: "flex", fontSize: 28, marginTop: 18, color: muted, maxWidth: 1000 }}>{card.subtitle}</div>
        {card.meta ? <div style={{ display: "flex", fontSize: 22, marginTop: 14, color: blood }}>{card.meta}</div> : null}
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" },
    },
  );
}