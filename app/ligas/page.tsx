import type { Metadata } from "next";
import { socialMetadata } from "@/lib/og-meta";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { cachedPublic, publicClient } from "@/lib/public-cache";
import type { League } from "@/lib/types";
import { Empty, LeagueStatusBadge, Panel } from "@/components/ui";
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
  const { data } = await publicClient()
    .from("leagues")
    .select("*")
    .neq("status", "borrador")
    .order("starts_on", { ascending: false });
  return (data ?? []) as League[];
});

export default async function LeaguesPage() {
  const leagues = await getLeagues();

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12">
      <header className="flex min-h-[min(40vh,calc(100vh-var(--hud-h)-14rem))] flex-col items-center justify-center py-10 text-center">
        <Icon name="knight-banner" size={48} className="text-gold motion-rise" aria-hidden />
        <h1 className="title-epic mt-4 text-5xl md:text-7xl motion-rise motion-rise-delay-1">Las Ligas</h1>
        <p className="subtitle-flavor mx-auto mt-4 max-w-2xl text-lg motion-rise motion-rise-delay-2">
          Convocatorias del Consejo de Robleda para las compañías del reino.
        </p>
      </header>

      <AdminActions
        className="mb-8 justify-center motion-rise motion-rise-delay-2"
        actions={[
          { href: "/admin/ligas#nueva", label: "Convocar liga", variant: "btn-blood" },
          { href: "/admin/ligas", label: "Gestionar ligas" },
        ]}
      />

      {leagues.length === 0 && <Empty>No hay ligas convocadas por ahora.</Empty>}

      <div className="flex flex-col gap-8">
        {leagues.map((l) => (
          <Link key={l.id} href={`/ligas/${l.slug}`} className="card-link hover:no-underline">
            <Panel>
              {l.banner_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.banner_url} alt="" className="-mx-6 -mt-6 mb-5 h-36 w-[calc(100%+3rem)] max-w-none object-cover opacity-80" />
              )}
              {/* Estado en la línea de la etiqueta: el título conserva todo el ancho y no se parte letra a letra. */}
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="label">Convocatoria</p>
                <LeagueStatusBadge status={l.status} />
              </div>
              <h2 className="gothic flex items-start gap-3 text-3xl md:text-4xl">
                <Icon name="tower-flag" className="mt-1 shrink-0 text-gold" />
                <span className="min-w-0">{l.name}</span>
              </h2>
              {l.tagline && <p className="subtitle-flavor mt-3 max-w-3xl text-base">{l.tagline}</p>}
              <dl className="mt-5 grid gap-2 text-sm sm:grid-cols-2">
                <div className="stat-line"><dt>Fechas</dt><dd>{fmtDate(l.starts_on)} — {fmtDate(l.ends_on)}</dd></div>
                <div className="stat-line"><dt>Periodicidad</dt><dd>{l.periodicity ?? "—"}</dd></div>
                <div className="stat-line"><dt>Sistema</dt><dd><SystemSeal system={l.game_system} short /></dd></div>
                <div className="stat-line"><dt>Premios</dt><dd>{l.prizes ? "Sí" : "Solo gloria"}</dd></div>
              </dl>
            </Panel>
          </Link>
        ))}
      </div>
    </div>
  );
}