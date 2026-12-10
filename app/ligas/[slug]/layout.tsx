import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { LeagueStatusBadge } from "@/components/ui";
import { ShareMenu } from "@/components/ShareMenu";
import { AdminActions } from "@/components/AdminActions";
import { SystemSeal } from "@/components/SystemSeal";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { absoluteUrl } from "@/lib/site";
import { shareLeague } from "@/lib/share-copy";
import { systemLabel } from "@/lib/rules";
import type { League } from "@/lib/types";

/**
 * Cabecera estable del hub de liga: no se remonta al cambiar solo ?tab=.
 */
export default async function LeagueLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const { profile } = await getViewer();
  const { data } = await supabase.from("leagues").select("*").eq("slug", slug).maybeSingle();
  if (!data) notFound();
  const league = data as League;
  const leagueShare = shareLeague({
    name: league.name,
    tagline: league.tagline,
    systemLabel: systemLabel(league.game_system),
  });

  return (
    <>
      <section className="hero-banner">
        {league.banner_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={league.banner_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
        )}
        <div className="relative mx-auto flex min-h-[min(48vh,calc(100vh-var(--hud-h)-10rem))] max-w-5xl flex-col items-center justify-center px-4 py-14 text-center">
          <p className="label motion-rise">Convocatoria de liga</p>
          <div className="motion-rise motion-rise-delay-1">
            <LeagueStatusBadge status={league.status} />
          </div>
          <h1 className="title-epic mt-4 text-4xl md:text-6xl motion-rise motion-rise-delay-1">{league.name}</h1>
          {league.tagline && (
            <p className="subtitle-flavor mx-auto mt-4 max-w-2xl text-lg md:text-xl motion-rise motion-rise-delay-2">
              {league.tagline}
            </p>
          )}
          <div className="mt-5 flex justify-center motion-rise motion-rise-delay-2">
            <SystemSeal system={league.game_system} size="xl" className="system-seal--banner" />
          </div>
          <p className="mt-4 text-muted motion-rise motion-rise-delay-2">
            {fmtDate(league.starts_on)} – {fmtDate(league.ends_on)}
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-2 motion-rise motion-rise-delay-2">
            <ShareMenu
              url={absoluteUrl(`/ligas/${league.slug}`)}
              title={leagueShare.title}
              text={leagueShare.text}
              textX={leagueShare.textX}
              cardType="league"
              cardId={league.id}
            />
            {profile && (
              <Link href={`/jugador/heroes/nuevo?liga=${league.slug}`} className="btn btn-sm">
                <Icon name="anvil-impact" /> Forjar para esta liga
              </Link>
            )}
          </div>
          <AdminActions
            className="mt-4 motion-rise motion-rise-delay-2"
            actions={[
              { href: `/admin/ligas/${league.id}`, label: "Editar liga", variant: "btn-blood" },
              { href: `/admin/ligas/${league.id}/tienda`, label: "Tienda (admin)" },
              { href: `/admin/ligas/${league.id}/stats`, label: "Estadísticas" },
            ]}
          />
        </div>
      </section>
      {children}
    </>
  );
}
