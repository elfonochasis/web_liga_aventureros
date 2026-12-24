import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Empty, Panel, ValidatedBadge } from "@/components/ui";
import { ShareMenu } from "@/components/ShareMenu";
import { SocialBlock } from "@/components/SocialBlock";
import { RichText } from "@/components/RichText";
import { fmtDate, fmtNum } from "@/lib/format";
import { absoluteUrl } from "@/lib/site";
import { socialMetadata } from "@/lib/og-meta";
import { shareGesta } from "@/lib/share-copy";
import { clipText } from "@/lib/rules/display";
import { gestaPublicPath, groupPublicPath, heroPublicPath, resolvePublicSlug } from "@/lib/slugs";

type ResultRow = {
  id: string;
  enemies_defeated: number;
  treasure_gold: number;
  xp_gained: number;
  died: boolean;
  notable_deed: string | null;
  heroes: { id: string; slug: string; name: string } | null;
};

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id: param } = await params;
  const supabase = await createClient();
  const { row } = await resolvePublicSlug(supabase, "mission_reports", param);
  if (!row || row.status !== "validado") return { title: "Gesta" };
  const { data } = await supabase
    .from("mission_reports")
    .select("slug, summary, adventures(title), groups(name), status")
    .eq("id", row.id)
    .eq("status", "validado")
    .maybeSingle();
  if (!data) return { title: "Gesta" };
  const adv = (data as { adventures?: { title?: string } | null }).adventures?.title ?? "Gesta";
  const group = (data as { groups?: { name?: string } | null }).groups?.name ?? "compañía";
  const slug = String((data as { slug: string }).slug);
  return socialMetadata({
    title: adv,
    description: data.summary?.slice(0, 160) || `Gesta validada de ${group}`,
    path: gestaPublicPath(slug),
    imagePath: `/og?title=${encodeURIComponent(adv)}&subtitle=${encodeURIComponent(group)}`,
  });
}

/** Gesta pública: solo informes validados. */
export default async function GestaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: param } = await params;
  const supabase = await createClient();
  const { row, redirectToSlug } = await resolvePublicSlug(supabase, "mission_reports", param);
  if (!row || row.status !== "validado") notFound();
  if (redirectToSlug) permanentRedirect(gestaPublicPath(redirectToSlug));

  const { data } = await supabase
    .from("mission_reports")
    .select(
      "id, slug, played_on, summary, status, adventures(title), groups(id, name, slug), leagues(name, slug)",
    )
    .eq("id", row.id)
    .eq("status", "validado")
    .maybeSingle();
  if (!data) notFound();

  const report = data as unknown as {
    id: string;
    slug: string;
    played_on: string;
    summary: string | null;
    adventures: { title: string } | null;
    groups: { id: string; name: string; slug: string } | null;
    leagues: { name: string; slug: string } | null;
  };

  const { data: resultsData } = await supabase
    .from("report_results")
    .select("id, enemies_defeated, treasure_gold, xp_gained, died, notable_deed, heroes(id, slug, name)")
    .eq("report_id", report.id);
  const results = (resultsData ?? []) as unknown as ResultRow[];

  const totals = results.reduce(
    (t, r) => ({ e: t.e + r.enemies_defeated, g: t.g + Number(r.treasure_gold), x: t.x + r.xp_gained }),
    { e: 0, g: 0, x: 0 },
  );

  const title = report.adventures?.title ?? "Gesta";
  const publicPath = gestaPublicPath(report.slug);
  const url = absoluteUrl(publicPath);
  const gestaShare = shareGesta({
    title,
    groupName: report.groups?.name,
    leagueName: report.leagues?.name,
    detail: report.summary ? clipText(report.summary, 160) : null,
  });

  return (
    <div className="page-shell mx-auto max-w-4xl px-4 py-6">
      <header className="mb-4 text-center">
        <p className="label mb-2">Gesta validada</p>
        <h1 className="title-tool text-3xl sm:text-4xl">{title}</h1>
        <p className="mt-2 text-muted">
          {fmtDate(report.played_on)}
          {report.groups && (
            <>
              {" · "}
              <Link href={groupPublicPath(report.groups.slug)}>{report.groups.name}</Link>
            </>
          )}
          {report.leagues && (
            <>
              {" · "}
              <Link href={`/ligas/${report.leagues.slug}`}>{report.leagues.name}</Link>
            </>
          )}
        </p>
        <div className="mt-2 flex justify-center">
          <ValidatedBadge validated />
        </div>
        <div className="mt-3 flex justify-center">
          <ShareMenu
            url={url}
            title={gestaShare.title}
            text={gestaShare.text}
            textX={gestaShare.textX}
            cardType="gesta"
            cardId={report.id}
          />
        </div>
      </header>

      {report.summary && (
        <Panel title="Relato">
          <div className="subtitle-flavor not-italic text-bone/90">
            <RichText text={report.summary} />
          </div>
        </Panel>
      )}

      <Panel title="Resultados" className="mt-5">
        <p className="mb-4 text-sm text-muted">
          <span className="t-red">{fmtNum(totals.e)} enemigos</span>
          <span className="t-grey"> · </span>
          <span className="t-unique">{fmtNum(totals.g)} mo</span>
          <span className="t-grey"> · </span>
          <span className="t-magic">{fmtNum(totals.x)} PX</span>
        </p>
        {results.length === 0 && <Empty>Sin participantes registrados.</Empty>}
        <ul className="flex flex-col gap-3">
          {results.map((r) => (
            <li key={r.id} className="border-b border-stone-light pb-3 last:border-0">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                {r.heroes ? (
                  <Link href={heroPublicPath(r.heroes.slug)} className="font-heading text-gold-bright">
                    {r.heroes.name}
                  </Link>
                ) : (
                  <span>Héroe</span>
                )}
                {r.died && <span className="t-red text-sm">cayó</span>}
              </div>
              <p className="text-sm text-muted">
                {fmtNum(r.enemies_defeated)} enemigos · {fmtNum(r.treasure_gold)} mo · {fmtNum(r.xp_gained)} PX
              </p>
              {r.notable_deed && <p className="mt-1 text-sm text-muted-strong">«{r.notable_deed}»</p>}
            </li>
          ))}
        </ul>
      </Panel>

      <div className="mt-5">
        <SocialBlock targetType="gesta" targetId={report.id} path={publicPath} />
      </div>
    </div>
  );
}
