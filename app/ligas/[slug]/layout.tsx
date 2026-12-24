import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/Icon";
import { LeagueStatusBadge } from "@/components/ui";
import { ShareMenu } from "@/components/ShareMenu";
import { AdminActions } from "@/components/AdminActions";
import { SystemSeal } from "@/components/SystemSeal";
import { getLeagueBySlug } from "@/lib/league-data";
import { getViewer } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { absoluteUrl } from "@/lib/site";
import { JsonLd } from "@/components/JsonLd";
import { shareLeague } from "@/lib/share-copy";
import { systemLabel } from "@/lib/rules";
import { LeagueHubFrame } from "@/components/LeagueHubFrame";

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
  const [league, { profile, supabase }] = await Promise.all([getLeagueBySlug(slug), getViewer()]);
  if (!league) notFound();
  const open = league.status === "inscripcion";
  // Directores con la liga en inscripción: acceso directo al formulario de inscripción de su compañía.
  let enrollHref: string | null = null;
  if (open && profile && (profile.role === "director" || profile.role === "admin")) {
    const { data: myGroups } = await supabase.from("groups").select("id").eq("director_id", profile.id).limit(2);
    const gs = myGroups ?? [];
    enrollHref =
      gs.length === 1
        ? `/director/grupos/${gs[0].id}?liga=${encodeURIComponent(league.slug)}#inscribir`
        : gs.length > 1
          ? "/director"
          : null;
  }
  const leagueShare = shareLeague({
    name: league.name,
    tagline: league.tagline,
    systemLabel: systemLabel(league.game_system),
  });

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Event",
          name: league.name,
          description: league.tagline || "Liga de juego organizado de La Marca del Este",
          url: absoluteUrl(`/ligas/${league.slug}`),
          ...(league.starts_on ? { startDate: league.starts_on } : {}),
          ...(league.ends_on ? { endDate: league.ends_on } : {}),
          eventAttendanceMode: "https://schema.org/MixedEventAttendanceMode",
          eventStatus: "https://schema.org/EventScheduled",
          location: { "@type": "Place", name: "Mesas de las compañías inscritas", address: { "@type": "PostalAddress", addressCountry: "ES" } },
          organizer: { "@type": "Organization", name: "La Liga de Aventureros", url: absoluteUrl("/") },
          inLanguage: "es-ES",
        }}
      />
      <LeagueHubFrame
        compact={
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
            <Link href={`/ligas/${league.slug}`} className="btn btn-ghost btn-sm">
              ← {league.name}
            </Link>
            <LeagueStatusBadge status={league.status} />
          </div>
        }
        banner={
          <section className="hero-banner">
            {league.banner_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={league.banner_url} alt="" className="absolute inset-0 h-full w-full object-cover opacity-30" />
            )}
            <div className="relative mx-auto flex max-w-5xl flex-col items-center justify-center px-4 py-6 text-center">
              <p className="label motion-rise">Convocatoria de liga</p>
              <div className="motion-rise motion-rise-delay-1">
                <LeagueStatusBadge status={league.status} />
              </div>
              <h1 className="title-epic mt-2 text-3xl md:text-5xl motion-rise motion-rise-delay-1">{league.name}</h1>
              {league.tagline && (
                <p className="subtitle-flavor mx-auto mt-2 max-w-2xl text-base md:text-lg motion-rise motion-rise-delay-2">
                  {league.tagline}
                </p>
              )}
              <div className="mt-3 flex justify-center motion-rise motion-rise-delay-2">
                <SystemSeal system={league.game_system} size="md" className="system-seal--banner" />
              </div>
              <p className="mt-2 text-sm text-muted motion-rise motion-rise-delay-2">
                {fmtDate(league.starts_on)} – {fmtDate(league.ends_on)}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 motion-rise motion-rise-delay-2">
                <ShareMenu
                  url={absoluteUrl(`/ligas/${league.slug}`)}
                  title={leagueShare.title}
                  text={leagueShare.text}
                  textX={leagueShare.textX}
                  cardType="league"
                  cardId={league.id}
                />
                {!profile && open && (
                  <Link href="/registro" className="btn btn-blood btn-sm">
                    <Icon name="quill-ink" /> Apúntate a la Liga
                  </Link>
                )}
                {enrollHref && (
                  <Link href={enrollHref} className="btn btn-blood btn-sm">
                    <Icon name="knight-banner" /> Inscribir mi compañía
                  </Link>
                )}
                {profile && (
                  <Link href={`/jugador/heroes/nuevo?liga=${league.slug}`} className={`btn btn-sm ${open && !enrollHref ? "btn-blood" : ""}`}>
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
        }
      >
        {children}
      </LeagueHubFrame>
    </>
  );
}
