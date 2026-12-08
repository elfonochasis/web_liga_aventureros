import type { Metadata } from "next";
import { Icon } from "@/components/Icon";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import type { League } from "@/lib/types";
import { Empty, LeagueStatusBadge, PageHeading, Panel } from "@/components/ui";
import { SystemSeal } from "@/components/SystemSeal";
import { AdminActions } from "@/components/AdminActions";
import { fmtDate } from "@/lib/format";

export const metadata: Metadata = { title: "Ligas" };

export default async function LeaguesPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("leagues").select("*").neq("status", "borrador").order("starts_on", { ascending: false });
  const leagues = (data ?? []) as League[];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <PageHeading icon="knight-banner" title="Las Ligas" subtitle="Convocatorias del Consejo de Robleda para las compañías del reino." />
      <AdminActions
        className="mb-8"
        actions={[
          { href: "/admin/ligas#nueva", label: "Convocar liga", variant: "btn-blood" },
          { href: "/admin/ligas", label: "Gestionar ligas" },
        ]}
      />
      {leagues.length === 0 && <Empty>No hay ligas convocadas por ahora.</Empty>}
      <div className="grid gap-8 md:grid-cols-2">
        {leagues.map((l) => (
          <Link key={l.id} href={`/ligas/${l.slug}`} className="card-link hover:no-underline">
            <Panel>
              {l.banner_url && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={l.banner_url} alt="" className="-mx-6 -mt-6 mb-5 h-40 w-[calc(100%+3rem)] max-w-none object-cover opacity-80" />
              )}
              <div className="flex items-start justify-between gap-3">
                <h2 className="flex items-center gap-3 text-2xl"><Icon name="tower-flag" className="text-gold" />{l.name}</h2>
                <LeagueStatusBadge status={l.status} />
              </div>
              {l.tagline && <p className="subtitle-flavor mt-2">{l.tagline}</p>}
              <dl className="mt-4 text-sm">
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
