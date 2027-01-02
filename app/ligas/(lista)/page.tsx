import { SECTIONS } from "@/lib/sections";
import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-meta";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import type { League } from "@/lib/types";
import { Empty, LeagueStatusBadge, PageHeading, PageShell, Panel } from "@/components/ui";
import { SystemSeal } from "@/components/SystemSeal";
import { AdminActions } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = socialMetadata({
  title: "Ligas",
  description:
    "Ligas de juego organizado de Aventuras y Crónicas de la Marca del Este: inscripciones abiertas, ligas en curso y ligas cerradas.",
  path: "/ligas",
});

const getLeagues = cachedPublic("leagues-list", async () => {
  const db = publicClient();
  const [{ data }, { data: entries }] = await Promise.all([
    db.from("leagues").select("*").neq("status", "borrador").order("starts_on", { ascending: false }),
    db.from("league_entries").select("league_id").eq("status", "aprobada"),
  ]);
  const count = new Map<string, number>();
  for (const e of (entries ?? []) as { league_id: string }[]) count.set(e.league_id, (count.get(e.league_id) ?? 0) + 1);
  return ((data ?? []) as League[]).map((l) => ({ ...l, companies: count.get(l.id) ?? 0 }));
});

type LeagueRow = League & { companies: number };

/** Tres apartados en el orden en que le interesan a quien llega: dónde apuntarse, qué se juega ya, qué terminó. */
const SECTIONS_BY_STATUS: { status: League["status"]; title: string; hint: string }[] = [
  { status: "inscripcion", title: "Inscripción abierta", hint: "Tu compañía aún puede apuntarse." },
  { status: "en_curso", title: "En curso", hint: "Se están jugando ahora: mira sus aventuras y su clasificación." },
  { status: "finalizada", title: "Terminadas", hint: "Resultados finales y crónicas de temporadas pasadas." },
];

export default async function LeaguesPage() {
  const leagues: LeagueRow[] = await getLeagues();

  return (
    <PageShell width="list">
      <PageHeading map={{ theme: "ligas" }} kicker={SECTIONS.ligas.description}
        icon="knight-banner"
        title="Las Ligas"
        subtitle="Temporadas de juego abiertas, en curso y terminadas. Entra en una para inscribirte, ver sus aventuras y su clasificación."
      />

      <AdminActions
        className="mb-8 justify-center motion-rise motion-rise-delay-2"
        actions={[
          { href: "/admin/ligas#nueva", label: "Convocar liga", variant: "btn-blood" },
          { href: "/admin/ligas", label: "Gestionar ligas" },
        ]}
      />

      {leagues.length === 0 && <Empty>No hay ligas convocadas por ahora.</Empty>}

      {SECTIONS_BY_STATUS.map(({ status, title, hint }) => {
        const list = leagues.filter((l) => l.status === status);
        if (!list.length) return null;
        return (
          <section key={status} className="mb-10" aria-labelledby={`ligas-${status}`}>
            <h2 id={`ligas-${status}`} className="title-tool text-2xl">
              {title} <span className="text-muted">({list.length})</span>
            </h2>
            <p className="mb-4 text-muted">{hint}</p>
            <div className="flex flex-col gap-5">
              {list.map((l) => (
                <LeagueCard key={l.id} league={l} />
              ))}
            </div>
          </section>
        );
      })}
    </PageShell>
  );
}

function LeagueCard({ league: l }: { league: LeagueRow }) {
  return (
    <Link href={`/ligas/${l.slug}`} className="card-link hover:no-underline">
      <Panel>
        {l.banner_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={l.banner_url} alt="" className="-mx-6 -mt-6 mb-4 h-24 w-[calc(100%+3rem)] max-w-none object-cover opacity-80" />
        )}
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <SystemSeal system={l.game_system} short />
          <LeagueStatusBadge status={l.status} />
        </div>
        <h3 className="gothic flex items-start gap-3 text-2xl md:text-3xl">
          <Icon name="tower-flag" className="mt-1 shrink-0 text-gold" />
          <span className="min-w-0">{l.name}</span>
        </h3>
        {l.tagline && <p className="subtitle-flavor mt-3 max-w-3xl text-base">{l.tagline}</p>}
        <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-3">
          <div className="stat-line"><dt>Fechas</dt><dd>{fmtDate(l.starts_on)} — {fmtDate(l.ends_on)}</dd></div>
          <div className="stat-line"><dt>Compañías</dt><dd>{l.companies}{l.max_groups ? ` de ${l.max_groups}` : ""}</dd></div>
          <div className="stat-line"><dt>Nivel máximo</dt><dd>{l.max_level ?? "Sin límite"}</dd></div>
        </dl>
        <p className="mt-4 font-heading text-gold">
          {l.status === "inscripcion" ? "Ver cómo inscribirse" : l.status === "en_curso" ? "Ver aventuras y clasificación" : "Ver resultados"} →
        </p>
      </Panel>
    </Link>
  );
}
